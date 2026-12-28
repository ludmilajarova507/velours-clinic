import { NextResponse } from "next/server";
import { BookingSource } from "@prisma/client";
import { z } from "zod";
import { requireTelegramUser } from "@/lib/telegram/initData";
import { prisma } from "@/lib/prisma";
import {
  BookingNotFoundError,
  BookingValidationError,
  SlotConflictError,
  createBooking,
} from "@/lib/booking/service";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  masterId: z.string().min(1, "Выберите специалиста"),
  serviceId: z.string().min(1, "Выберите процедуру"),
  startsAt: z.string().datetime("Некорректная дата и время"),
  clientName: z.string().trim().min(2, "Укажите ваше имя"),
  clientPhone: z.string().trim().min(10, "Укажите корректный телефон"),
  comment: z.string().trim().max(400).optional(),
});

export async function GET(request: Request) {
  const auth = requireTelegramUser(request);
  if (auth.error) return auth.error;

  const client = await prisma.client.findUnique({
    where: { telegramChatId: auth.telegramChatId },
    select: { id: true },
  });

  if (!client) {
    return NextResponse.json({ bookings: [] });
  }

  const bookings = await prisma.booking.findMany({
    where: { clientId: client.id },
    orderBy: { startsAt: "desc" },
    take: 50,
    include: {
      master: { select: { id: true, name: true, shortName: true, slug: true } },
      service: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({
    bookings: bookings.map((b) => ({
      id: b.id,
      startsAt: b.startsAt.toISOString(),
      endsAt: b.endsAt.toISOString(),
      durationMinutes: b.durationMinutes,
      priceRub: Math.round(b.priceCents / 100),
      status: b.status,
      master: b.master,
      service: b.service,
    })),
  });
}

export async function POST(request: Request) {
  const auth = requireTelegramUser(request);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля" },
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
      telegramChatId: auth.telegramChatId,
      telegramUsername: auth.tgUser.username ?? null,
      source: BookingSource.TELEGRAM_MINIAPP,
    });

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          startsAt: booking.startsAt.toISOString(),
          endsAt: booking.endsAt.toISOString(),
          status: booking.status,
          priceRub: Math.round(booking.priceCents / 100),
          masterName: booking.master.name,
          serviceName: booking.service.name,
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
    console.error("POST /api/tg/bookings error:", err);
    return NextResponse.json(
      { error: "Не удалось создать запись" },
      { status: 500 }
    );
  }
}
