import crypto from "node:crypto";
import { NextResponse } from "next/server";

export interface TelegramWebAppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface VerifiedInitData {
  user: TelegramWebAppUser;
  authDate: number;
  queryId?: string;
}

export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds = 86400
): VerifiedInitData | null {
  if (!initData || !botToken) return null;

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;

    const authDateStr = params.get("auth_date");
    const authDate = authDateStr ? Number(authDateStr) : 0;
    if (!Number.isFinite(authDate) || authDate <= 0) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (nowSec - authDate > maxAgeSeconds || authDate > nowSec + 300) {
      return null;
    }

    const pairs: string[] = [];
    for (const [key, value] of params.entries()) {
      if (key === "hash") continue;
      pairs.push(`${key}=${value}`);
    }
    pairs.sort((a, b) => a.localeCompare(b));
    const dataCheckString = pairs.join("\n");

    const secretKey = crypto
      .createHmac("sha256", "WebAppData")
      .update(botToken)
      .digest();
    const computedHex = crypto
      .createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");

    const expectedBuf = Buffer.from(computedHex, "hex");
    const actualBuf = Buffer.from(hash, "hex");
    if (expectedBuf.length !== actualBuf.length) return null;
    if (!crypto.timingSafeEqual(expectedBuf, actualBuf)) return null;

    const userRaw = params.get("user");
    if (!userRaw) return null;
    const user = JSON.parse(userRaw) as TelegramWebAppUser;
    if (!user || typeof user.id !== "number" || typeof user.first_name !== "string") {
      return null;
    }

    return {
      user,
      authDate,
      queryId: params.get("query_id") ?? undefined,
    };
  } catch {
    return null;
  }
}

export function requireTelegramUser(
  request: Request
):
  | {
      tgUser: TelegramWebAppUser;
      telegramChatId: string;
      error?: never;
    }
  | {
      tgUser?: never;
      telegramChatId?: never;
      error: NextResponse;
    } {
  const initData = request.headers.get("x-telegram-init-data") ?? "";
  if (!initData) {
    return {
      error: NextResponse.json(
        { error: "Требуется авторизация через Telegram Mini App" },
        { status: 401 }
      ),
    };
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? "";
  if (!botToken) {
    return {
      error: NextResponse.json(
        { error: "TELEGRAM_BOT_TOKEN не настроен на сервере" },
        { status: 503 }
      ),
    };
  }

  const verified = verifyTelegramInitData(initData, botToken);
  if (!verified) {
    return {
      error: NextResponse.json(
        { error: "Недействительная или устаревшая подпись Telegram initData" },
        { status: 401 }
      ),
    };
  }

  return {
    tgUser: verified.user,
    telegramChatId: String(verified.user.id),
  };
}
