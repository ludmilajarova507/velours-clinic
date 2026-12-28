import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireMasterSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  addDaysToDateString,
  getClinicDateString,
  getClinicTimeZone,
  zonedDateTimeToUtc,
} from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") || "week";
  const tz = getClinicTimeZone();
  const todayStr = getClinicDateString(new Date(), tz);

  const where: Prisma.BookingWhereInput = { masterId: auth.masterId };
  if (scope === "today") {
    where.startsAt = {
      gte: zonedDateTimeToUtc(todayStr, "00:00", tz),
      lt: zonedDateTimeToUtc(addDaysToDateString(todayStr, 1), "00:00", tz),
    };
  } else if (scope === "week") {
    where.startsAt = {
      gte: zonedDateTimeToUtc(todayStr, "00:00", tz),
      lt: zonedDateTimeToUtc(addDaysToDateString(todayStr, 7), "00:00", tz),
    };
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: { startsAt: scope === "all" ? "desc" : "asc" },
    take: 200,
    include: {
      service: { select: { id: true, name: true } },
      client: { select: { id: true, name: true, phone: true } },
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
      comment: b.comment,
      service: b.service,
      client: b.client,
    })),
  });
}
