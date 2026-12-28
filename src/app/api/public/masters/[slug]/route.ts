import { NextResponse } from "next/server";
import { getPublicMasterDetail } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const master = await getPublicMasterDetail(slug);
    if (!master) {
      return NextResponse.json(
        { error: "Специалист не найден" },
        { status: 404 }
      );
    }
    return NextResponse.json({ master });
  } catch (err) {
    console.error("GET /api/public/masters/[slug] error:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить профиль специалиста" },
      { status: 500 }
    );
  }
}
