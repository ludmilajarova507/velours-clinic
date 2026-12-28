import { NextResponse } from "next/server";
import { BookingStatus, Role } from "@prisma/client";
import { z } from "zod";
import { requireMasterSession } from "@/lib/auth/session";
import {
  BookingForbiddenError,
  BookingNotFoundError,
  updateBookingStatus,
} from "@/lib/booking/service";

export const dynamic = "force-dynamic";

const statusSchema = z.object({
  status: z.enum(["COMPLETED", "NO_SHOW"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Допустимы только статусы COMPLETED или NO_SHOW" },
      { status: 400 }
    );
  }

  try {
    const updated = await updateBookingStatus({
      bookingId: id,
      status: parsed.data.status as BookingStatus,
      actorRole: Role.MASTER,
      actorMasterId: auth.masterId,
    });
    return NextResponse.json({ booking: updated });
  } catch (err) {
    if (err instanceof BookingNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof BookingForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    console.error("PATCH /api/master/bookings/[id]/status error:", err);
    return NextResponse.json(
      { error: "Не удалось обновить статус записи" },
      { status: 500 }
    );
  }
}
