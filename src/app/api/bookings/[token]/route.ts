import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { linkToken: token },
      select: {
        id: true,
        linkToken: true,
        startsAt: true,
        endsAt: true,
        durationMinutes: true,
        priceCents: true,
        status: true,
        master: { select: { name: true, slug: true, grade: true } },
        service: { select: { name: true, slug: true } },
        client: { select: { name: true, telegramChatId: true } },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Запись не найдена" }, { status: 404 });
    }

    return NextResponse.json({
      booking: {
        id: booking.id,
        linkToken: booking.linkToken,
        startsAt: booking.startsAt.toISOString(),
        endsAt: booking.endsAt.toISOString(),
        durationMinutes: booking.durationMinutes,
        priceRub: Math.round(booking.priceCents / 100),
        status: booking.status,
        masterName: booking.master.name,
        masterSlug: booking.master.slug,
        masterGrade: booking.master.grade,
        serviceName: booking.service.name,
        serviceSlug: booking.service.slug,
        clientFirstName: booking.client.name.split(" ")[0] ?? booking.client.name,
        telegramLinked: Boolean(booking.client.telegramChatId),
      },
    });
  } catch (err) {
    console.error("GET /api/bookings/[token] error:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить информацию о записи" },
      { status: 500 }
    );
  }
}
