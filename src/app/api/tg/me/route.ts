import { NextResponse } from "next/server";
import { requireTelegramUser } from "@/lib/telegram/initData";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireTelegramUser(request);
  if (auth.error) return auth.error;

  const client = await prisma.client.findUnique({
    where: { telegramChatId: auth.telegramChatId },
    select: {
      id: true,
      name: true,
      phone: true,
      telegramUsername: true,
    },
  });

  return NextResponse.json({
    telegramUser: auth.tgUser,
    client,
  });
}
