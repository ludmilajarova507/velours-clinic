import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { dbDateToDateString } from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

const timeRegex = /^\d{2}:\d{2}$/;

const updateScheduleSchema = z.object({
  hours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        isWorking: z.boolean(),
        startTime: z.string().regex(timeRegex),
        endTime: z.string().regex(timeRegex),
        breakStart: z.string().regex(timeRegex).nullable().optional(),
        breakEnd: z.string().regex(timeRegex).nullable().optional(),
      })
    )
    .length(7),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id: masterId } = await context.params;
  const [hours, exceptions] = await Promise.all([
    prisma.workingHours.findMany({
      where: { masterId },
      orderBy: { dayOfWeek: "asc" },
    }),
    prisma.scheduleException.findMany({
      where: { masterId },
      orderBy: { date: "asc" },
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

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id: masterId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = updateScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте расписание" },
      { status: 400 }
    );
  }

  await prisma.$transaction(
    parsed.data.hours.map((h) =>
      prisma.workingHours.upsert({
        where: { masterId_dayOfWeek: { masterId, dayOfWeek: h.dayOfWeek } },
        update: {
          isWorking: h.isWorking,
          startTime: h.startTime,
          endTime: h.endTime,
          breakStart: h.breakStart || null,
          breakEnd: h.breakEnd || null,
        },
        create: {
          masterId,
          dayOfWeek: h.dayOfWeek,
          isWorking: h.isWorking,
          startTime: h.startTime,
          endTime: h.endTime,
          breakStart: h.breakStart || null,
          breakEnd: h.breakEnd || null,
        },
      })
    )
  );

  return NextResponse.json({ ok: true });
}
