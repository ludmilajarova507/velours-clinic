import { NextResponse } from "next/server";
import { requireMasterSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { dbDateToDateString } from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const [hours, exceptions] = await Promise.all([
    prisma.workingHours.findMany({
      where: { masterId: auth.masterId },
      orderBy: { dayOfWeek: "asc" },
    }),
    prisma.scheduleException.findMany({
      where: { masterId: auth.masterId },
      orderBy: { date: "desc" },
    }),
  ]);

  return NextResponse.json({
    hours,
    exceptions: exceptions.map((ex) => ({
      ...ex,
      date: dbDateToDateString(ex.date),
    })),
  });
}
