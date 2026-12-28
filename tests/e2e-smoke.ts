import "dotenv/config";
import assert from "node:assert/strict";
import { prisma } from "../src/lib/prisma";
import {
  addDaysToDateString,
  getClinicDateString,
  getClinicTimeZone,
} from "../src/lib/scheduling/timezone";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";

function extractCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  return setCookie.split(";")[0] ?? "";
}

async function main() {
  console.log(`Running E2E smoke checks against ${BASE}...`);

  // 1. Public & shell pages return 200
  const routes = [
    "/",
    "/services",
    "/masters",
    "/masters/elena-vorontsova",
    "/booking",
    "/about",
    "/contacts",
    "/login",
    "/tg",
  ];
  for (const r of routes) {
    const res = await fetch(`${BASE}${r}`);
    assert.equal(res.status, 200, `Expected 200 for ${r}, got ${res.status}`);
  }
  console.log(`  [PASS] All ${routes.length} key pages returned HTTP 200`);

  // 2. Cron endpoint security
  const cronUnauth = await fetch(`${BASE}/api/cron/notifications`);
  assert.equal(cronUnauth.status, 401, "Cron must return 401 without CRON_SECRET");

  const cronSecret = process.env.CRON_SECRET;
  assert.ok(cronSecret, "CRON_SECRET must be set in .env");
  const cronAuth = await fetch(`${BASE}/api/cron/notifications`, {
    headers: { Authorization: `Bearer ${cronSecret}` },
  });
  assert.equal(cronAuth.status, 200, `Cron with secret failed: ${cronAuth.status}`);
  const cronJson = (await cronAuth.json()) as { ok: boolean };
  assert.equal(cronJson.ok, true);
  console.log("  [PASS] /api/cron/notifications enforces CRON_SECRET (401 / 200)");

  // 3. Telegram Mini App unauthenticated guard
  const tgUnauth = await fetch(`${BASE}/api/tg/me`);
  assert.equal(tgUnauth.status, 401);
  console.log("  [PASS] /api/tg/me returns 401 without initData");

  // 4. Full booking lifecycle + 409 conflict
  const mastersRes = await fetch(`${BASE}/api/public/masters`);
  const mastersData = (await mastersRes.json()) as {
    masters: Array<{ id: string; slug: string; serviceSlugs: string[] }>;
  };
  const master = mastersData.masters[0];
  assert.ok(master);
  const serviceSlug = master.serviceSlugs[0];

  const tz = getClinicTimeZone();
  let chosenSlotStart = "";
  for (let offset = 2; offset <= 12; offset++) {
    const d = addDaysToDateString(getClinicDateString(new Date(), tz), offset);
    const avRes = await fetch(
      `${BASE}/api/availability?masterId=${master.id}&serviceSlug=${serviceSlug}&date=${d}`
    );
    const avData = (await avRes.json()) as { slots: Array<{ start: string }> };
    if (avData.slots.length > 0) {
      chosenSlotStart = avData.slots[0].start;
      break;
    }
  }
  assert.ok(chosenSlotStart, "Expected to find at least one free slot");

  const testPhone = "+7 (900) 777-88-99";
  const normalizedPhone = "79007778899";
  let createdBookingId = "";

  try {
    const create1 = await fetch(`${BASE}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        masterId: master.id,
        serviceSlug,
        startsAt: chosenSlotStart,
        clientName: "E2E Тестовый Клиент",
        clientPhone: testPhone,
      }),
    });
    assert.equal(create1.status, 201, `Expected 201, got ${create1.status}`);
    const body1 = (await create1.json()) as {
      booking: { id: string; linkToken: string };
    };
    createdBookingId = body1.booking.id;

    // Duplicate booking for the exact same slot -> 409 Conflict
    const create2 = await fetch(`${BASE}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        masterId: master.id,
        serviceSlug,
        startsAt: chosenSlotStart,
        clientName: "E2E Конфликт",
        clientPhone: "+7 (900) 777-88-00",
      }),
    });
    assert.equal(create2.status, 409, `Expected 409, got ${create2.status}`);
    const body2 = (await create2.json()) as {
      code: string;
      availableSlots: unknown[];
    };
    assert.equal(body2.code, "SLOT_CONFLICT");
    assert.ok(Array.isArray(body2.availableSlots));

    // Fetch by linkToken
    const tokenRes = await fetch(`${BASE}/api/bookings/${body1.booking.linkToken}`);
    assert.equal(tokenRes.status, 200);
    console.log("  [PASS] Booking create (201) -> duplicate (409 SLOT_CONFLICT) -> token lookup (200)");
  } finally {
    if (createdBookingId) {
      await prisma.booking.deleteMany({ where: { id: createdBookingId } });
    }
    await prisma.client.deleteMany({
      where: { phone: { in: [normalizedPhone, "79007778800"] } },
    });
  }

  // 5. RBAC checks (ADMIN & MASTER)
  const adminLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SEED_ADMIN_EMAIL || "admin@velours-clinic.ru",
      password: process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!",
    }),
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = extractCookie(adminLogin);
  const adminAnalytics = await fetch(`${BASE}/api/admin/analytics`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminAnalytics.status, 200);

  const masterLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "elena@velours-clinic.ru",
      password: "Master123!",
    }),
  });
  assert.equal(masterLogin.status, 200);
  const masterCookie = extractCookie(masterLogin);

  const masterBlocked = await fetch(`${BASE}/api/admin/analytics`, {
    headers: { Cookie: masterCookie },
  });
  assert.equal(masterBlocked.status, 403);

  const masterStats = await fetch(`${BASE}/api/master/stats`, {
    headers: { Cookie: masterCookie },
  });
  assert.equal(masterStats.status, 200);
  console.log("  [PASS] RBAC checks passed (ADMIN=200, MASTER→admin=403, MASTER→stats=200)");

  await prisma.$disconnect();
  console.log("All E2E smoke checks PASSED.");
}

main().catch(async (err) => {
  console.error("E2E smoke check FAILED:", err);
  await prisma.$disconnect();
  process.exit(1);
});
