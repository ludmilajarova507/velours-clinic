import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { verifyTelegramInitData } from "../src/lib/telegram/initData";

function signInitData(
  fields: Record<string, string>,
  botToken: string
): string {
  const params = new URLSearchParams(fields);
  const dataCheckString = Array.from(params.entries())
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");
  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();
  const hash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");
  params.set("hash", hash);
  return params.toString();
}

test("accepts valid HMAC-SHA256 Telegram initData", () => {
  const token = "999999:TEST_TOKEN_VELOURS";
  const nowSec = Math.floor(Date.now() / 1000);
  const initData = signInitData(
    {
      auth_date: String(nowSec),
      user: JSON.stringify({ id: 123456, first_name: "Elena", username: "elena_v" }),
    },
    token
  );
  const verified = verifyTelegramInitData(initData, token);
  assert.ok(verified);
  assert.equal(verified.user.id, 123456);
  assert.equal(verified.user.first_name, "Elena");
});

test("rejects tampered Telegram initData", () => {
  const token = "999999:TEST_TOKEN_VELOURS";
  const nowSec = Math.floor(Date.now() / 1000);
  const initData = signInitData(
    {
      auth_date: String(nowSec),
      user: JSON.stringify({ id: 123456, first_name: "Elena" }),
    },
    token
  );
  const params = new URLSearchParams(initData);
  params.set("user", JSON.stringify({ id: 654321, first_name: "Attacker" }));
  assert.equal(verifyTelegramInitData(params.toString(), token), null);
});

test("rejects expired Telegram initData", () => {
  const token = "999999:TEST_TOKEN_VELOURS";
  const oldSec = Math.floor(Date.now() / 1000) - 60 * 60 * 48;
  const initData = signInitData(
    {
      auth_date: String(oldSec),
      user: JSON.stringify({ id: 123456, first_name: "Elena" }),
    },
    token
  );
  assert.equal(verifyTelegramInitData(initData, token), null);
});
