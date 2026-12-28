import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMasterSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  clientId: z.string().min(1),
  content: z.string().trim().min(2, "Введите текст заметки").max(2000),
});

const patchSchema = z.object({
  id: z.string().min(1),
  content: z.string().trim().min(2, "Введите текст заметки").max(2000),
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

  const hasRelation = await prisma.booking.findFirst({
    where: { clientId: parsed.data.clientId, masterId: auth.masterId },
    select: { id: true },
  });
  if (!hasRelation) {
    return NextResponse.json(
      { error: "Нельзя добавлять заметки к чужому клиенту" },
      { status: 403 }
    );
  }

  const note = await prisma.clientNote.create({
    data: {
      clientId: parsed.data.clientId,
      masterId: auth.masterId,
      content: parsed.data.content,
    },
  });

  return NextResponse.json({ note }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля" },
      { status: 400 }
    );
  }

  const result = await prisma.clientNote.updateMany({
    where: { id: parsed.data.id, masterId: auth.masterId },
    data: { content: parsed.data.content },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "Заметка не найдена" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Требуется id заметки" }, { status: 400 });
  }

  await prisma.clientNote.deleteMany({
    where: { id, masterId: auth.masterId },
  });

  return NextResponse.json({ ok: true });
}
