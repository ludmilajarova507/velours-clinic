import { NextResponse } from "next/server";
import { requireMasterSession } from "@/lib/auth/session";
import { getClinicAnalytics } from "@/lib/analytics/metrics";
import { prisma } from "@/lib/prisma";
import {
  addDaysToDateString,
  getClinicDateString,
  getClinicTimeZone,
  isValidDateString,
} from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireMasterSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const tz = getClinicTimeZone();
  const todayStr = getClinicDateString(new Date(), tz);
  const from = searchParams.get("from") || addDaysToDateString(todayStr, -30);
  const to = searchParams.get("to") || addDaysToDateString(todayStr, 7);

  if (!isValidDateString(from) || !isValidDateString(to) || from > to) {
    return NextResponse.json({ error: "Некорректный диапазон дат" }, { status: 400 });
  }

  const [analytics, reviews] = await Promise.all([
    getClinicAnalytics({
      fromDateStr: from,
      toDateStr: to,
      masterId: auth.masterId,
    }),
    prisma.review.findMany({
      where: { masterId: auth.masterId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const avgRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2)
        )
      : 5.0;

  return NextResponse.json({
    analytics,
    rating: avgRating,
    reviewsCount: reviews.length,
    reviews: reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      serviceName: r.serviceName,
      rating: r.rating,
      comment: r.comment,
      adminReply: r.adminReply,
      isPublished: r.isPublished,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
