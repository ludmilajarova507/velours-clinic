import { NextResponse } from "next/server";
import { getPublicServicesData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicServicesData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/public/services error:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить каталог услуг" },
      { status: 500 }
    );
  }
}
