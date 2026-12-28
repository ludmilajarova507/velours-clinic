import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().trim().min(2, "Укажите заголовок кейса"),
  caption: z.string().trim().max(400).optional(),
  imageUrl: z.string().trim().min(1, "Укажите URL изображения"),
  serviceTag: z.string().trim().max(120).optional(),
  sessions: z.string().trim().max(120).optional(),
});

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function POST(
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля" },
      { status: 400 }
    );
  }

  const maxSort = await prisma.portfolioItem.aggregate({
    where: { masterId },
    _max: { sortOrder: true },
  });

  const item = await prisma.portfolioItem.create({
    data: {
      masterId,
      title: parsed.data.title,
      caption: parsed.data.caption || null,
      imageUrl: parsed.data.imageUrl,
      serviceTag: parsed.data.serviceTag || null,
      sessions: parsed.data.sessions || null,
      sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(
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

  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный порядок" }, { status: 400 });
  }

  await prisma.$transaction(
    parsed.data.orderedIds.map((itemId, idx) =>
      prisma.portfolioItem.updateMany({
        where: { id: itemId, masterId },
        data: { sortOrder: idx },
      })
    )
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id: masterId } = await context.params;
  const { searchParams } = new URL(request.url);
  const itemId = searchParams.get("itemId");
  if (!itemId) {
    return NextResponse.json({ error: "Требуется itemId" }, { status: 400 });
  }

  await prisma.portfolioItem.deleteMany({ where: { id: itemId, masterId } });
  return NextResponse.json({ ok: true });
}
