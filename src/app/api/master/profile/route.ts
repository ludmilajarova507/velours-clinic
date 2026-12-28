import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMasterSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  bio: z.string().trim().min(5).max(1500).optional(),
  approach: z.string().trim().min(5).max(1000).optional(),
  specializations: z.array(z.string().trim().min(1)).max(15).optional(),
  photoUrl: z.string().trim().min(1).max(500).optional(),
});

export async function GET() {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const master = await prisma.master.findUnique({
    where: { id: auth.masterId },
    include: {
      portfolio: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!master) {
    return NextResponse.json({ error: "Профиль не найден" }, { status: 404 });
  }

  return NextResponse.json({
    profile: {
      id: master.id,
      slug: master.slug,
      name: master.name,
      grade: master.grade,
      experienceYears: master.experienceYears,
      bio: master.bio,
      approach: master.approach,
      specializations: master.specializations,
      photoUrl: master.photoUrl,
      portfolio: master.portfolio,
    },
  });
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

  const d = parsed.data;
  const updated = await prisma.master.update({
    where: { id: auth.masterId },
    data: {
      ...(d.bio !== undefined ? { bio: d.bio } : {}),
      ...(d.approach !== undefined ? { approach: d.approach } : {}),
      ...(d.specializations !== undefined ? { specializations: d.specializations } : {}),
      ...(d.photoUrl !== undefined ? { photoUrl: d.photoUrl } : {}),
    },
  });

  return NextResponse.json({ profile: updated });
}
