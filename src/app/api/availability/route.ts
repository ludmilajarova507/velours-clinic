import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAvailableSlotsForMaster } from "@/lib/scheduling/slots";
import { getClinicTimeZone, isValidDateString } from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    masterId: z.string().min(1).optional(),
    masterSlug: z.string().min(1).optional(),
    serviceId: z.string().min(1).optional(),
    serviceSlug: z.string().min(1).optional(),
    date: z.string().refine(isValidDateString, "Некорректный формат даты (YYYY-MM-DD)"),
    excludeBookingId: z.string().min(1).optional(),
  })
  .refine((d) => Boolean(d.masterId || d.masterSlug), {
    message: "Требуется masterId или masterSlug",
  });

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    masterId: searchParams.get("masterId") ?? undefined,
    masterSlug: searchParams.get("masterSlug") ?? undefined,
    serviceId: searchParams.get("serviceId") ?? undefined,
    serviceSlug: searchParams.get("serviceSlug") ?? undefined,
    date: searchParams.get("date") ?? "",
    excludeBookingId: searchParams.get("excludeBookingId") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некорректные параметры запроса" },
      { status: 400 }
    );
  }

  try {
    const master = parsed.data.masterId
      ? await prisma.master.findUnique({ where: { id: parsed.data.masterId } })
      : await prisma.master.findUnique({ where: { slug: parsed.data.masterSlug! } });

    if (!master || !master.isActive) {
      return NextResponse.json(
        { error: "Специалист не найден" },
        { status: 404 }
      );
    }

    let durationMinutes = 45;
    if (parsed.data.serviceId || parsed.data.serviceSlug) {
      const service = parsed.data.serviceId
        ? await prisma.service.findUnique({ where: { id: parsed.data.serviceId } })
        : await prisma.service.findUnique({ where: { slug: parsed.data.serviceSlug! } });

      if (!service || !service.isActive) {
        return NextResponse.json(
          { error: "Процедура не найдена" },
          { status: 404 }
        );
      }

      const masterService = await prisma.masterService.findUnique({
        where: {
          masterId_serviceId: { masterId: master.id, serviceId: service.id },
        },
      });
      durationMinutes =
        masterService?.customDurationMinutes ?? service.durationMinutes;
    }

    const slots = await getAvailableSlotsForMaster({
      masterId: master.id,
      dateStr: parsed.data.date,
      durationMinutes,
      excludeBookingId: parsed.data.excludeBookingId,
    });

    return NextResponse.json({
      date: parsed.data.date,
      timeZone: getClinicTimeZone(),
      durationMinutes,
      masterId: master.id,
      slots,
    });
  } catch (err) {
    console.error("GET /api/availability error:", err);
    return NextResponse.json(
      { error: "Не удалось рассчитать свободные слоты" },
      { status: 500 }
    );
  }
}
