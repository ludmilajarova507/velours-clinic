import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getClinicAnalytics } from "@/lib/analytics/metrics";
import {
  addDaysToDateString,
  getClinicDateString,
  getClinicTimeZone,
  isValidDateString,
} from "@/lib/scheduling/timezone";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const tz = getClinicTimeZone();
  const todayStr = getClinicDateString(new Date(), tz);
  const fromParam = searchParams.get("from") || addDaysToDateString(todayStr, -30);
  const toParam = searchParams.get("to") || addDaysToDateString(todayStr, 7);
  const masterId = searchParams.get("masterId") || null;

  if (!isValidDateString(fromParam) || !isValidDateString(toParam)) {
    return NextResponse.json(
      { error: "Некорректный формат дат (ожидается YYYY-MM-DD)" },
      { status: 400 }
    );
  }
  if (fromParam > toParam) {
    return NextResponse.json(
      { error: "Дата начала не может быть позже даты окончания" },
      { status: 400 }
    );
  }

  try {
    const analytics = await getClinicAnalytics({
      fromDateStr: fromParam,
      toDateStr: toParam,
      masterId,
    });
    return NextResponse.json(analytics);
  } catch (err) {
    console.error("GET /api/admin/analytics error:", err);
    return NextResponse.json(
      { error: "Не удалось рассчитать аналитику" },
      { status: 500 }
    );
  }
}
