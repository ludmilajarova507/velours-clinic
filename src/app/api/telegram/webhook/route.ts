import { NextResponse } from "next/server";
import { webhookCallback } from "grammy";
import { createTelegramBot } from "@/lib/telegram/bot";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN не настроен" },
      { status: 503 }
    );
  }

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret) {
    const incoming = request.headers.get("x-telegram-bot-api-secret-token");
    if (incoming !== secret) {
      return NextResponse.json({ error: "Invalid secret token" }, { status: 401 });
    }
  }

  const bot = createTelegramBot(token);
  const handleUpdate = webhookCallback(bot, "std/http");
  return handleUpdate(request);
}
