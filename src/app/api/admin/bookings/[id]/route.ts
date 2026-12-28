import { NextResponse } from "next/server";
import { BookingStatus, Role } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import {
  BookingNotFoundError,
  BookingValidationError,
  SlotConflictError,
  cancelBooking,
  rescheduleBooking,
  updateBookingStatus,
} from "@/lib/booking/service";

export const dynamic = "force-dynamic";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("status"),
    status: z.nativeEnum(BookingStatus),
  }),
  z.object({
    action: z.literal("reschedule"),
    newStartsAt: z.string().datetime(),
    allowOutsideSchedule: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("cancel"),
    reason: z.string().max(400).optional(),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.action === "status") {
      const updated = await updateBookingStatus({
        bookingId: id,
        status: parsed.data.status,
        actorRole: Role.ADMIN,
      });
      return NextResponse.json({ booking: updated });
    }
    if (parsed.data.action === "reschedule") {
      const updated = await rescheduleBooking({
        bookingId: id,
        newStartsAt: new Date(parsed.data.newStartsAt),
        actorRole: Role.ADMIN,
        allowOutsideSchedule: Boolean(parsed.data.allowOutsideSchedule),
      });
      return NextResponse.json({ booking: updated });
    }
    const updated = await cancelBooking({
      bookingId: id,
      reason: parsed.data.reason,
      actorRole: Role.ADMIN,
    });
    return NextResponse.json({ booking: updated });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json(
        { error: err.message, code: err.code, availableSlots: err.availableSlots },
        { status: 409 }
      );
    }
    if (err instanceof BookingNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof BookingValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("PATCH /api/admin/bookings/[id] error:", err);
    return NextResponse.json({ error: "Не удалось обновить запись" }, { status: 500 });
  }
}
