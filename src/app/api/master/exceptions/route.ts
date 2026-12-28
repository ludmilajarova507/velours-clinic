import { NextResponse } from "next/server";
import { ExceptionStatus, ExceptionType, Role } from "@prisma/client";
import { z } from "zod";
import { requireMasterSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  dateStringToDbDate,
  dbDateToDateString,
  isValidDateString,
} from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

const timeRegex = /^\d{2}:\d{2}$/;

const createSchema = z.object({
  date: z.string().refine(isValidDateString, "Некорректная дата (YYYY-MM-DD)"),
  type: z.nativeEnum(ExceptionType),
  startTime: z.string().regex(timeRegex).optional().nullable(),
  endTime: z.string().regex(timeRegex).optional().nullable(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  const auth = await requireMasterSession();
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
      { error: "Укажите корректный интервал времени" },
      { status: 400 }
    );
  }

  const created = await prisma.scheduleException.create({
    data: {
      masterId: auth.masterId,
      date: dateStringToDbDate(d.date),
      type: d.type,
      startTime: d.startTime || null,
      endTime: d.endTime || null,
      reason: d.reason || null,
      status: ExceptionStatus.PENDING,
      createdByRole: Role.MASTER,
    },
  });

  return NextResponse.json(
    { exception: { ...created, date: dbDateToDateString(created.date) } },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Требуется id" }, { status: 400 });
  }

  const res = await prisma.scheduleException.deleteMany({
    where: {
      id,
      masterId: auth.masterId,
      status: ExceptionStatus.PENDING,
    },
  });

  if (res.count === 0) {
    return NextResponse.json(
      { error: "Можно отменить только свой запрос со статусом PENDING" },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
