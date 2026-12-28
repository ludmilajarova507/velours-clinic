import { NextResponse } from "next/server";
import { ExceptionStatus, ExceptionType, Role } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  dateStringToDbDate,
  dbDateToDateString,
  isValidDateString,
} from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

const timeRegex = /^\d{2}:\d{2}$/;

const createSchema = z.object({
  masterId: z.string().min(1, "Выберите врача"),
  date: z.string().refine(isValidDateString, "Некорректная дата (YYYY-MM-DD)"),
  type: z.nativeEnum(ExceptionType),
  startTime: z.string().regex(timeRegex).optional().nullable(),
  endTime: z.string().regex(timeRegex).optional().nullable(),
  reason: z.string().trim().max(300).optional(),
});

export async function GET(request: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const masterId = searchParams.get("masterId") || undefined;

  const exceptions = await prisma.scheduleException.findMany({
    where: masterId ? { masterId } : {},
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: { master: { select: { id: true, name: true } } },
  });

  return NextResponse.json({
    exceptions: exceptions.map((ex) => ({
      ...ex,
      date: dbDateToDateString(ex.date),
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (
    (d.type === ExceptionType.CUSTOM_HOURS ||
      d.type === ExceptionType.EXTRA_BREAK) &&
    (!d.startTime || !d.endTime || d.endTime <= d.startTime)
  ) {
    return NextResponse.json(
      { error: "Укажите корректный интервал времени (конец должен быть позже начала)" },
      { status: 400 }
    );
  }

  const created = await prisma.scheduleException.create({
    data: {
      masterId: d.masterId,
      date: dateStringToDbDate(d.date),
      type: d.type,
      startTime: d.startTime || null,
      endTime: d.endTime || null,
      reason: d.reason || null,
      status: ExceptionStatus.APPROVED,
      createdByRole: Role.ADMIN,
    },
  });

  return NextResponse.json(
    { exception: { ...created, date: dbDateToDateString(created.date) } },
    { status: 201 }
  );
}
