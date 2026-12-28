import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const updateMasterSchema = z.object({
  name: z.string().trim().min(2).optional(),
  shortName: z.string().trim().min(2).optional(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  grade: z.string().trim().min(2).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  bio: z.string().trim().min(5).optional(),
  approach: z.string().trim().min(5).optional(),
  specializations: z.array(z.string().trim().min(1)).optional(),
  photoUrl: z.string().trim().min(1).optional(),
  telegramChatId: z.string().trim().optional().nullable(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
  serviceIds: z.array(z.string()).optional(),
  accountEmail: z.string().trim().email().optional().or(z.literal("")),
  accountPassword: z.string().min(6).optional().or(z.literal("")),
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

  const parsed = updateMasterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте данные" },
      { status: 400 }
    );
  }

  const existing = await prisma.master.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Специалист не найден" }, { status: 404 });
  }

  try {
    const d = parsed.data;
    let userId = existing.userId;

    if (d.accountEmail) {
      const email = d.accountEmail.toLowerCase();
      if (userId) {
        const updateUser: {
          email: string;
          name?: string;
          isActive?: boolean;
          passwordHash?: string;
        } = {
          email,
          ...(d.name ? { name: d.name } : {}),
          ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        };
        if (d.accountPassword) {
          updateUser.passwordHash = await hashPassword(d.accountPassword);
        }
        await prisma.user.update({ where: { id: userId }, data: updateUser });
      } else if (d.accountPassword) {
        const passwordHash = await hashPassword(d.accountPassword);
        const created = await prisma.user.create({
          data: {
            email,
            passwordHash,
            role: Role.MASTER,
            name: d.name ?? existing.name,
            isActive: d.isActive ?? existing.isActive,
          },
        });
        userId = created.id;
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (d.serviceIds) {
        await tx.masterService.deleteMany({ where: { masterId: id } });
        if (d.serviceIds.length > 0) {
          await tx.masterService.createMany({
            data: d.serviceIds.map((serviceId) => ({ masterId: id, serviceId })),
          });
        }
      }

      return tx.master.update({
        where: { id },
        data: {
          ...(d.name !== undefined ? { name: d.name } : {}),
          ...(d.shortName !== undefined ? { shortName: d.shortName } : {}),
          ...(d.slug !== undefined ? { slug: d.slug } : {}),
          ...(d.grade !== undefined ? { grade: d.grade } : {}),
          ...(d.experienceYears !== undefined ? { experienceYears: d.experienceYears } : {}),
          ...(d.bio !== undefined ? { bio: d.bio } : {}),
          ...(d.approach !== undefined ? { approach: d.approach } : {}),
          ...(d.specializations !== undefined ? { specializations: d.specializations } : {}),
          ...(d.photoUrl !== undefined ? { photoUrl: d.photoUrl } : {}),
          ...(d.telegramChatId !== undefined
            ? { telegramChatId: d.telegramChatId || null }
            : {}),
          ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
          ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
          ...(userId !== existing.userId ? { userId } : {}),
        },
      });
    });

    return NextResponse.json({ master: updated });
  } catch (err) {
    console.error("PATCH /api/admin/masters/[id] error:", err);
    return NextResponse.json(
      { error: "Не удалось обновить профиль (проверьте уникальность slug/email/Telegram ID)" },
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
  const bookingsCount = await prisma.booking.count({ where: { masterId: id } });

  if (bookingsCount > 0) {
    await prisma.master.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({
      deactivated: true,
      message: "У врача есть история записей, поэтому профиль скрыт (деактивирован).",
    });
  }

  await prisma.master.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
