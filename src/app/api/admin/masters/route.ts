import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const createMasterSchema = z.object({
  name: z.string().trim().min(2, "Укажите ФИО врача"),
  shortName: z.string().trim().min(2, "Укажите краткое имя"),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug: только строчные латинские буквы, цифры и дефис"),
  grade: z.string().trim().min(2, "Укажите грейд / должность"),
  experienceYears: z.coerce.number().int().min(0).max(60),
  bio: z.string().trim().min(5, "Укажите описание"),
  approach: z.string().trim().min(5, "Укажите подход к работе"),
  specializations: z.array(z.string().trim().min(1)).default([]),
  photoUrl: z.string().trim().min(1, "Укажите URL фото"),
  telegramChatId: z.string().trim().optional().nullable(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
  serviceIds: z.array(z.string()).default([]),
  accountEmail: z.string().trim().email().optional().or(z.literal("")),
  accountPassword: z.string().min(6).optional().or(z.literal("")),
});

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const [masters, services] = await Promise.all([
    prisma.master.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        user: { select: { id: true, email: true, isActive: true } },
        portfolio: { orderBy: { sortOrder: "asc" } },
        services: { select: { serviceId: true } },
        _count: { select: { bookings: true, reviews: true } },
      },
    }),
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({
    masters: masters.map((m) => ({
      id: m.id,
      slug: m.slug,
      name: m.name,
      shortName: m.shortName,
      grade: m.grade,
      experienceYears: m.experienceYears,
      bio: m.bio,
      approach: m.approach,
      specializations: m.specializations,
      photoUrl: m.photoUrl,
      telegramChatId: m.telegramChatId,
      sortOrder: m.sortOrder,
      isActive: m.isActive,
      accountEmail: m.user?.email ?? "",
      serviceIds: m.services.map((s) => s.serviceId),
      portfolio: m.portfolio,
      bookingsCount: m._count.bookings,
      reviewsCount: m._count.reviews,
    })),
    services,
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

  const parsed = createMasterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля формы" },
      { status: 400 }
    );
  }

  try {
    const d = parsed.data;
    let userId: string | null = null;
    if (d.accountEmail && d.accountPassword) {
      const passwordHash = await hashPassword(d.accountPassword);
      const user = await prisma.user.create({
        data: {
          email: d.accountEmail.toLowerCase(),
          passwordHash,
          role: Role.MASTER,
          name: d.name,
          isActive: d.isActive,
        },
      });
      userId = user.id;
    }

    const master = await prisma.master.create({
      data: {
        userId,
        slug: d.slug,
        name: d.name,
        shortName: d.shortName,
        grade: d.grade,
        experienceYears: d.experienceYears,
        bio: d.bio,
        approach: d.approach,
        specializations: d.specializations,
        photoUrl: d.photoUrl,
        telegramChatId: d.telegramChatId || null,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
        services: {
          create: d.serviceIds.map((serviceId) => ({ serviceId })),
        },
        hours: {
          create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            dayOfWeek,
            isWorking: dayOfWeek !== 0,
            startTime: "10:00",
            endTime: "20:00",
            breakStart: "14:00",
            breakEnd: "15:00",
          })),
        },
      },
    });

    return NextResponse.json({ master }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/masters error:", err);
    return NextResponse.json(
      { error: "Не удалось создать врача (возможно, slug или email уже заняты)" },
      { status: 409 }
    );
  }
}
