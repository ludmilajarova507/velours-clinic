import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  categoryId: z.string().min(1).optional(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  name: z.string().trim().min(2).optional(),
  shortDescription: z.string().trim().min(4).optional(),
  fullDescription: z.string().trim().min(4).optional(),
  durationMinutes: z.coerce.number().int().min(15).max(360).optional(),
  priceRub: z.coerce.number().min(0).max(5000000).optional(),
  priceFrom: z.boolean().optional(),
  tag: z.string().trim().max(60).optional().nullable(),
  isPopular: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().optional(),
  masterIds: z.array(z.string()).optional(),
});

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

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля" },
      { status: 400 }
    );
  }

  try {
    const d = parsed.data;
    const service = await prisma.$transaction(async (tx) => {
      if (d.masterIds) {
        await tx.masterService.deleteMany({ where: { serviceId: id } });
        if (d.masterIds.length > 0) {
          await tx.masterService.createMany({
            data: d.masterIds.map((masterId) => ({ serviceId: id, masterId })),
          });
        }
      }
      return tx.service.update({
        where: { id },
        data: {
          ...(d.categoryId !== undefined ? { categoryId: d.categoryId } : {}),
          ...(d.slug !== undefined ? { slug: d.slug } : {}),
          ...(d.name !== undefined ? { name: d.name } : {}),
          ...(d.shortDescription !== undefined
            ? { shortDescription: d.shortDescription }
            : {}),
          ...(d.fullDescription !== undefined
            ? { fullDescription: d.fullDescription }
            : {}),
          ...(d.durationMinutes !== undefined
            ? { durationMinutes: d.durationMinutes }
            : {}),
          ...(d.priceRub !== undefined
            ? { priceCents: Math.round(d.priceRub * 100) }
            : {}),
          ...(d.priceFrom !== undefined ? { priceFrom: d.priceFrom } : {}),
          ...(d.tag !== undefined ? { tag: d.tag || null } : {}),
          ...(d.isPopular !== undefined ? { isPopular: d.isPopular } : {}),
          ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
          ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        },
      });
    });

    return NextResponse.json({ service });
  } catch (err) {
    console.error("PATCH /api/admin/services/[id] error:", err);
    return NextResponse.json(
      { error: "Не удалось обновить услугу" },
      { status: 409 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const count = await prisma.booking.count({ where: { serviceId: id } });
  if (count > 0) {
    await prisma.service.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({
      deactivated: true,
      message: "У услуги есть записи, поэтому она скрыта из каталога.",
    });
  }

  await prisma.service.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
