import { NextResponse } from "next/server";
import { getPublicMastersData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const masters = await getPublicMastersData();
    return NextResponse.json({ masters });
  } catch (err) {
    console.error("GET /api/public/masters error:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить список специалистов" },
      { status: 500 }
    );
  }
}
