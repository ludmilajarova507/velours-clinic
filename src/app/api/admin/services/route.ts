import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const createServiceSchema = z.object({
  categoryId: z.string().min(1, "Выберите категорию"),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug: только латинские строчные буквы, цифры и дефис"),
  name: z.string().trim().min(2, "Укажите название услуги"),
  shortDescription: z.string().trim().min(4, "Укажите краткое описание"),
  fullDescription: z.string().trim().min(4, "Укажите полное описание"),
  durationMinutes: z.coerce.number().int().min(15).max(360),
  priceRub: z.coerce.number().min(0).max(5000000),
  priceFrom: z.boolean().default(false),
  tag: z.string().trim().max(60).optional().nullable(),
  isPopular: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
  masterIds: z.array(z.string()).default([]),
});

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const [categories, services, masters] = await Promise.all([
    prisma.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.service.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        masters: { select: { masterId: true } },
        _count: { select: { bookings: true } },
      },
    }),
    prisma.master.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, isActive: true },
    }),
  ]);

  return NextResponse.json({
    categories,
    masters,
    services: services.map((s) => ({
      id: s.id,
      categoryId: s.categoryId,
      categoryName: s.category.name,
      slug: s.slug,
      name: s.name,
      shortDescription: s.shortDescription,
      fullDescription: s.fullDescription,
      durationMinutes: s.durationMinutes,
      priceRub: Math.round(s.priceCents / 100),
      priceFrom: s.priceFrom,
      tag: s.tag,
      isPopular: s.isPopular,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
      masterIds: s.masters.map((m) => m.masterId),
      bookingsCount: s._count.bookings,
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

  const parsed = createServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля" },
      { status: 400 }
    );
  }

  try {
    const d = parsed.data;
    const service = await prisma.service.create({
      data: {
        categoryId: d.categoryId,
        slug: d.slug,
        name: d.name,
        shortDescription: d.shortDescription,
        fullDescription: d.fullDescription,
        durationMinutes: d.durationMinutes,
        priceCents: Math.round(d.priceRub * 100),
        priceFrom: d.priceFrom,
        tag: d.tag || null,
        isPopular: d.isPopular,
        isActive: d.isActive,
        sortOrder: d.sortOrder,
        masters: {
          create: d.masterIds.map((masterId) => ({ masterId })),
        },
      },
    });
    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/services error:", err);
    return NextResponse.json(
      { error: "Не удалось создать услугу (проверьте уникальность slug)" },
      { status: 409 }
    );
  }
}
