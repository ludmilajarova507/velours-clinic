import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { BookingStatus, NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  sendReminder1h,
  sendReminder24h,
  sendReviewRequest,
} from "@/lib/telegram/notifications";

export const dynamic = "force-dynamic";

function secretsEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function authorizeCron(request: Request): NextResponse | null {
  const expected = process.env.CRON_SECRET;
  if (!expected || expected.length < 16) {
    return NextResponse.json(
      { error: "CRON_SECRET не настроен на сервере" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerToken = request.headers.get("x-cron-secret")?.trim() ?? "";
  const provided = bearerToken || headerToken;

  if (!provided || !secretsEqual(provided, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

async function handleCron(request: Request) {
  const authError = authorizeCron(request);
  if (authError) return authError;

  const now = new Date();
  const h23 = new Date(now.getTime() + 23 * 3600_000);
  const h25 = new Date(now.getTime() + 25 * 3600_000);
  const m45 = new Date(now.getTime() + 45 * 60_000);
  const m75 = new Date(now.getTime() + 75 * 60_000);
  const m30Ago = new Date(now.getTime() - 30 * 60_000);
  const h24Ago = new Date(now.getTime() - 24 * 3600_000);
  const h48Ago = new Date(now.getTime() - 48 * 3600_000);

  try {
    const [candidates24h, candidates1h, candidatesReview] = await Promise.all([
      prisma.booking.findMany({
        where: {
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          startsAt: { gte: h23, lte: h25 },
          client: { telegramChatId: { not: null } },
          notifications: {
            none: { type: NotificationType.REMINDER_24H },
          },
        },
        select: { id: true },
      }),
      prisma.booking.findMany({
        where: {
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          startsAt: { gte: m45, lte: m75 },
          client: { telegramChatId: { not: null } },
          notifications: {
            none: { type: NotificationType.REMINDER_1H },
          },
        },
        select: { id: true },
      }),
      prisma.booking.findMany({
        where: {
          client: { telegramChatId: { not: null } },
          review: null,
          notifications: {
            none: { type: NotificationType.REVIEW_REQUEST },
          },
          OR: [
            {
              status: BookingStatus.COMPLETED,
              endsAt: { gte: h48Ago },
            },
            {
              status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
              endsAt: { lte: m30Ago, gte: h24Ago },
            },
          ],
        },
        select: { id: true },
      }),
    ]);

    let sent24h = 0;
    let sent1h = 0;
    let sentReviews = 0;

    for (const b of candidates24h) {
      if (await sendReminder24h(b.id)) sent24h += 1;
    }
    for (const b of candidates1h) {
      if (await sendReminder1h(b.id)) sent1h += 1;
    }
    for (const b of candidatesReview) {
      if (await sendReviewRequest(b.id)) sentReviews += 1;
    }

    return NextResponse.json({
      ok: true,
      checkedAt: now.toISOString(),
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      candidates: {
        reminder24h: candidates24h.length,
        reminder1h: candidates1h.length,
        reviewRequest: candidatesReview.length,
      },
      sent: {
        reminder24h: sent24h,
        reminder1h: sent1h,
        reviewRequest: sentReviews,
      },
    });
  } catch (err) {
    console.error("Cron notifications error:", err);
    return NextResponse.json(
      { error: "Ошибка выполнения cron-задачи" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
