import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { BookingSource, BookingStatus } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import {
  SlotConflictError,
  createBooking,
} from "../src/lib/booking/service";
import {
  addDaysToDateString,
  getClinicDateString,
  getClinicTimeZone,
  zonedDateTimeToUtc,
} from "../src/lib/scheduling/timezone";

test("concurrent bookings for the same slot allow exactly 1 and reject 4 with 409", async () => {
  const master = await prisma.master.findFirst({
    where: { isActive: true },
    include: {
      services: { take: 1, include: { service: true } },
    },
  });
  assert.ok(master, "Expected at least one active master in DB");
  const service = master.services[0]?.service;
  assert.ok(service, "Expected at least one service linked to the master");

  const tz = getClinicTimeZone();
  const targetDateStr = addDaysToDateString(getClinicDateString(new Date(), tz), 35);
  const slotStartUtc = zonedDateTimeToUtc(targetDateStr, "11:00", tz);
  const phones = [
    "79005550001",
    "79005550002",
    "79005550003",
    "79005550004",
    "79005550005",
  ];

  // Clean up any leftovers from previous runs
  await prisma.booking.deleteMany({
    where: { masterId: master.id, startsAt: slotStartUtc },
  });
  await prisma.client.deleteMany({
    where: { phone: { in: phones } },
  });

  try {
    const results = await Promise.allSettled(
      phones.map((phone, idx) =>
        createBooking({
          masterId: master.id,
          serviceId: service.id,
          startsAt: slotStartUtc,
          clientName: `Concurrency Test ${idx + 1}`,
          clientPhone: phone,
          source: BookingSource.WEB,
          allowOutsideSchedule: true, // forces simultaneous INSERT to hit DB btree_gist EXCLUDE constraint!
        })
      )
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === "rejected"
    );

    assert.equal(
      fulfilled.length,
      1,
      `Expected exactly 1 booking to succeed, got ${fulfilled.length}`
    );
    assert.equal(
      rejected.length,
      4,
      `Expected 4 concurrent attempts to be rejected, got ${rejected.length}`
    );

    for (const r of rejected) {
      assert.ok(
        r.reason instanceof SlotConflictError,
        `Expected SlotConflictError (409), got: ${String(r.reason)}`
      );
      assert.equal(r.reason.status, 409);
      assert.equal(r.reason.code, "SLOT_CONFLICT");
    }

    const dbCount = await prisma.booking.count({
      where: {
        masterId: master.id,
        startsAt: slotStartUtc,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
      },
    });
    assert.equal(dbCount, 1, "DB should contain exactly 1 active booking for the slot");
  } finally {
    await prisma.booking.deleteMany({
      where: { masterId: master.id, startsAt: slotStartUtc },
    });
    await prisma.client.deleteMany({
      where: { phone: { in: phones } },
    });
    await prisma.$disconnect();
  }
});
