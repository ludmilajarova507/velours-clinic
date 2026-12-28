import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTelegramUser } from "@/lib/telegram/initData";
import {
  BookingForbiddenError,
  BookingNotFoundError,
  BookingValidationError,
  SlotConflictError,
  rescheduleBooking,
} from "@/lib/booking/service";

export const dynamic = "force-dynamic";

const schema = z.object({
  newStartsAt: z.string().datetime("Некорректная дата и время"),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireTelegramUser(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте время" },
      { status: 400 }
    );
  }

  try {
    const updated = await rescheduleBooking({
      bookingId: id,
      newStartsAt: new Date(parsed.data.newStartsAt),
      actorTelegramChatId: auth.telegramChatId,
    });
    return NextResponse.json({ booking: updated });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          availableSlots: err.availableSlots,
        },
        { status: 409 }
      );
    }
    if (err instanceof BookingForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof BookingNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof BookingValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("PATCH /api/tg/bookings/[id]/reschedule error:", err);
    return NextResponse.json({ error: "Не удалось перенести запись" }, { status: 500 });
  }
}
