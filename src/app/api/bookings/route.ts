import { NextResponse } from "next/server";
import { BookingSource } from "@prisma/client";
import { z } from "zod";
import {
  BookingForbiddenError,
  BookingNotFoundError,
  BookingValidationError,
  SlotConflictError,
  createBooking,
} from "@/lib/booking/service";

const createBookingSchema = z
  .object({
    masterId: z.string().min(1).optional(),
    masterSlug: z.string().min(1).optional(),
    serviceId: z.string().min(1).optional(),
    serviceSlug: z.string().min(1).optional(),
    startsAt: z.string().datetime({ message: "Некорректная дата/время (ISO)" }),
    clientName: z.string().trim().min(2, "Укажите ваше имя (минимум 2 символа)").max(120),
    clientPhone: z.string().trim().min(10, "Укажите корректный номер телефона").max(32),
    comment: z.string().trim().max(500).optional(),
  })
  .refine((d) => Boolean(d.masterId || d.masterSlug), {
    message: "Выберите специалиста",
  })
  .refine((d) => Boolean(d.serviceId || d.serviceSlug), {
    message: "Выберите процедуру",
  });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте заполнение полей" },
      { status: 400 }
    );
  }

  try {
    const booking = await createBooking({
      masterId: parsed.data.masterId,
      masterSlug: parsed.data.masterSlug,
      serviceId: parsed.data.serviceId,
      serviceSlug: parsed.data.serviceSlug,
      startsAt: new Date(parsed.data.startsAt),
      clientName: parsed.data.clientName,
      clientPhone: parsed.data.clientPhone,
      comment: parsed.data.comment ?? null,
      source: BookingSource.WEB,
    });

    const botUsername =
      process.env.TELEGRAM_BOT_USERNAME ||
      process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ||
      "velours_clinic_bot";

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          linkToken: booking.linkToken,
          startsAt: booking.startsAt.toISOString(),
          endsAt: booking.endsAt.toISOString(),
          status: booking.status,
          priceRub: Math.round(booking.priceCents / 100),
          durationMinutes: booking.durationMinutes,
          masterName: booking.master.name,
          masterSlug: booking.master.slug,
          serviceName: booking.service.name,
          clientName: booking.client.name,
          telegramDeepLink: `https://t.me/${botUsername}?start=booking_${booking.linkToken}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          date: err.date,
          availableSlots: err.availableSlots,
        },
        { status: 409 }
      );
    }
    if (err instanceof BookingValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof BookingNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof BookingForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    console.error("POST /api/bookings error:", err);
    return NextResponse.json(
      { error: "Не удалось создать запись. Попробуйте позже." },
      { status: 500 }
    );
  }
}
