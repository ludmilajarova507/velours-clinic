import { NextResponse } from "next/server";
import { requireMasterSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const { id: clientId } = await context.params;

  const bookings = await prisma.booking.findMany({
    where: { clientId, masterId: auth.masterId },
    orderBy: { startsAt: "desc" },
    include: {
      service: { select: { name: true } },
    },
  });

  if (bookings.length === 0) {
    return NextResponse.json(
      { error: "Клиент не найден среди ваших записей" },
      { status: 404 }
    );
  }

  const [client, notes] = await Promise.all([
    prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true, name: true, phone: true, email: true, telegramUsername: true },
    }),
    prisma.clientNote.findMany({
      where: { clientId, masterId: auth.masterId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!client) {
    return NextResponse.json({ error: "Клиент не найден" }, { status: 404 });
  }

  return NextResponse.json({
    client,
    bookings: bookings.map((b) => ({
      id: b.id,
      startsAt: b.startsAt.toISOString(),
      durationMinutes: b.durationMinutes,
      priceRub: Math.round(b.priceCents / 100),
      status: b.status,
      serviceName: b.service.name,
      comment: b.comment,
    })),
    notes: notes.map((n) => ({
      id: n.id,
      content: n.content,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
    })),
  });
}
