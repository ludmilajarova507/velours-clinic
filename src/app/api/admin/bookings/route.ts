import { NextResponse } from "next/server";
import { BookingSource, BookingStatus, type Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  BookingNotFoundError,
  BookingValidationError,
  SlotConflictError,
  createBooking,
} from "@/lib/booking/service";
import {
  addDaysToDateString,
  getClinicTimeZone,
  isValidDateString,
  zonedDateTimeToUtc,
} from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

const createAdminBookingSchema = z.object({
  masterId: z.string().min(1, "Выберите врача"),
  serviceId: z.string().min(1, "Выберите процедуру"),
  startsAt: z.string().datetime("Некорректная дата/время"),
  clientName: z.string().trim().min(2, "Укажите имя клиента"),
  clientPhone: z.string().trim().min(10, "Укажите телефон клиента"),
  comment: z.string().trim().max(500).optional(),
  allowOutsideSchedule: z.boolean().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const masterId = searchParams.get("masterId") || "";
  const status = searchParams.get("status") || "";
  const q = (searchParams.get("q") || "").trim();

  const tz = getClinicTimeZone();
  const where: Prisma.BookingWhereInput = {};

  if (from && isValidDateString(from)) {
    where.startsAt = {
      ...(typeof where.startsAt === "object" ? where.startsAt : {}),
      gte: zonedDateTimeToUtc(from, "00:00", tz),
    };
  }
  if (to && isValidDateString(to)) {
    where.startsAt = {
      ...(typeof where.startsAt === "object" ? where.startsAt : {}),
      lt: zonedDateTimeToUtc(addDaysToDateString(to, 1), "00:00", tz),
    };
  }
  if (masterId) where.masterId = masterId;
  if (
    status &&
    Object.values(BookingStatus).includes(status as BookingStatus)
  ) {
    where.status = status as BookingStatus;
  }
  if (q) {
    where.OR = [
      { client: { name: { contains: q, mode: "insensitive" } } },
      { client: { phone: { contains: q.replace(/\D/g, "") || q } } },
      { service: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [bookings, masters, services] = await Promise.all([
    prisma.booking.findMany({
      where,
      orderBy: { startsAt: "desc" },
      take: 250,
      include: {
        master: { select: { id: true, name: true, slug: true } },
        service: { select: { id: true, name: true, slug: true } },
        client: {
          select: { id: true, name: true, phone: true, telegramChatId: true },
        },
      },
    }),
    prisma.master.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isActive: true },
    }),
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        masters: { select: { masterId: true } },
      },
    }),
  ]);

  return NextResponse.json({
    bookings: bookings.map((b) => ({
      id: b.id,
      startsAt: b.startsAt.toISOString(),
      endsAt: b.endsAt.toISOString(),
      durationMinutes: b.durationMinutes,
      priceRub: Math.round(b.priceCents / 100),
      status: b.status,
      source: b.source,
      comment: b.comment,
      cancelledReason: b.cancelledReason,
      linkToken: b.linkToken,
      master: b.master,
      service: b.service,
      client: {
        id: b.client.id,
        name: b.client.name,
        phone: b.client.phone,
        telegramLinked: Boolean(b.client.telegramChatId),
      },
    })),
    masters,
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      durationMinutes: s.durationMinutes,
      priceRub: Math.round(s.priceCents / 100),
      masterIds: s.masters.map((ms) => ms.masterId),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = createAdminBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля формы" },
      { status: 400 }
    );
  }

  try {
    const booking = await createBooking({
      masterId: parsed.data.masterId,
      serviceId: parsed.data.serviceId,
      startsAt: new Date(parsed.data.startsAt),
      clientName: parsed.data.clientName,
      clientPhone: parsed.data.clientPhone,
      comment: parsed.data.comment ?? null,
      source: BookingSource.ADMIN,
      status: BookingStatus.CONFIRMED,
      allowOutsideSchedule: Boolean(parsed.data.allowOutsideSchedule),
    });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json(
        { error: err.message, code: err.code, availableSlots: err.availableSlots },
        { status: 409 }
      );
    }
    if (err instanceof BookingValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof BookingNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error("POST /api/admin/bookings error:", err);
    return NextResponse.json({ error: "Ошибка создания записи" }, { status: 500 });
  }
}
