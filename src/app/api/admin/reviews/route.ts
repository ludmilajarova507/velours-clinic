import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter") || "all";

  const reviews = await prisma.review.findMany({
    where:
      filter === "published"
        ? { isPublished: true }
        : filter === "hidden"
          ? { isPublished: false }
          : {},
    orderBy: { createdAt: "desc" },
    include: {
      master: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({
    reviews: reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      serviceName: r.serviceName,
      rating: r.rating,
      comment: r.comment,
      adminReply: r.adminReply,
      isPublished: r.isPublished,
      createdAt: r.createdAt.toISOString(),
      master: r.master,
    })),
  });
}
