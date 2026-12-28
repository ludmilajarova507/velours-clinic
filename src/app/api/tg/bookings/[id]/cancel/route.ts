import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTelegramUser } from "@/lib/telegram/initData";
import {
  BookingForbiddenError,
  BookingNotFoundError,
  BookingValidationError,
  cancelBooking,
} from "@/lib/booking/service";

export const dynamic = "force-dynamic";

const schema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireTelegramUser(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = schema.safeParse(body);
  try {
    const updated = await cancelBooking({
      bookingId: id,
      reason: parsed.success ? parsed.data.reason : "Отменено в Telegram Mini App",
      actorTelegramChatId: auth.telegramChatId,
    });
    return NextResponse.json({ booking: updated });
  } catch (err) {
    if (err instanceof BookingForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof BookingNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof BookingValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("PATCH /api/tg/bookings/[id]/cancel error:", err);
    return NextResponse.json({ error: "Не удалось отменить запись" }, { status: 500 });
  }
}
