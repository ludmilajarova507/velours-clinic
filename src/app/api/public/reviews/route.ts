import { NextResponse } from "next/server";
import { getPublicReviews } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const reviews = await getPublicReviews(24);
    return NextResponse.json({ reviews });
  } catch (err) {
    console.error("GET /api/public/reviews error:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить отзывы" },
      { status: 500 }
    );
  }
}
