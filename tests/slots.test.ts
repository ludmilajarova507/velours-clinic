import assert from "node:assert/strict";
import test from "node:test";
import { ExceptionStatus, ExceptionType } from "@prisma/client";
import { computeAvailableSlots } from "../src/lib/scheduling/slots";
import { zonedDateTimeToUtc } from "../src/lib/scheduling/timezone";

const TZ = "Europe/Moscow";
const DATE = "2027-01-15";
const BASE_HOURS = {
  dayOfWeek: 5,
  isWorking: true,
  startTime: "10:00",
  endTime: "20:00",
  breakStart: "14:00",
  breakEnd: "15:00",
};
const EARLY_NOW = zonedDateTimeToUtc("2027-01-10", "08:00", TZ);

test("regular working day excludes lunch break and respects service duration", () => {
  const slots = computeAvailableSlots({
    dateStr: DATE,
    durationMinutes: 60,
    workingHours: BASE_HOURS,
    exceptions: [],
    bookings: [],
    now: EARLY_NOW,
    minLeadMinutes: 60,
    stepMinutes: 30,
    timeZone: TZ,
  });

  const labels = slots.map((s) => s.label);
  assert.ok(labels.includes("10:00"));
  assert.ok(labels.includes("13:00"));
  assert.ok(!labels.includes("13:30"), "13:30-14:30 overlaps lunch 14:00-15:00");
  assert.ok(!labels.includes("14:00"));
  assert.ok(!labels.includes("14:30"));
  assert.ok(labels.includes("15:00"));
  assert.ok(labels.includes("19:00"));
  assert.ok(!labels.includes("19:30"), "19:30-20:30 exceeds shift end 20:00");
});

test("DAY_OFF, VACATION, and SICK_LEAVE block the entire day", () => {
  for (const type of [
    ExceptionType.DAY_OFF,
    ExceptionType.VACATION,
    ExceptionType.SICK_LEAVE,
  ]) {
    const slots = computeAvailableSlots({
      dateStr: DATE,
      durationMinutes: 45,
      workingHours: BASE_HOURS,
      exceptions: [
        {
          date: DATE,
          type,
          startTime: null,
          endTime: null,
          status: ExceptionStatus.APPROVED,
        },
      ],
      bookings: [],
      now: EARLY_NOW,
      timeZone: TZ,
    });
    assert.equal(slots.length, 0, `${type} should yield zero slots`);
  }
});

test("CUSTOM_HOURS overrides regular day off", () => {
  const slots = computeAvailableSlots({
    dateStr: DATE,
    durationMinutes: 60,
    workingHours: { ...BASE_HOURS, isWorking: false, breakStart: null, breakEnd: null },
    exceptions: [
      {
        date: DATE,
        type: ExceptionType.CUSTOM_HOURS,
        startTime: "12:00",
        endTime: "16:00",
        status: ExceptionStatus.APPROVED,
      },
    ],
    bookings: [],
    now: EARLY_NOW,
    timeZone: TZ,
  });

  const labels = slots.map((s) => s.label);
  assert.deepEqual(labels, ["12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00"]);
});

test("EXTRA_BREAK and existing bookings carve out overlapping slots", () => {
  const existingBooking = {
    startsAt: zonedDateTimeToUtc(DATE, "11:00", TZ),
    endsAt: zonedDateTimeToUtc(DATE, "12:00", TZ),
  };

  const slots = computeAvailableSlots({
    dateStr: DATE,
    durationMinutes: 60,
    workingHours: BASE_HOURS,
    exceptions: [
      {
        date: DATE,
        type: ExceptionType.EXTRA_BREAK,
        startTime: "16:00",
        endTime: "17:00",
        status: ExceptionStatus.APPROVED,
      },
    ],
    bookings: [existingBooking],
    now: EARLY_NOW,
    timeZone: TZ,
  });

  const labels = slots.map((s) => s.label);
  assert.ok(labels.includes("10:00"));
  assert.ok(!labels.includes("10:30"));
  assert.ok(!labels.includes("11:00"));
  assert.ok(!labels.includes("11:30"));
  assert.ok(labels.includes("12:00"));
  assert.ok(!labels.includes("15:30"));
  assert.ok(!labels.includes("16:00"));
  assert.ok(labels.includes("17:00"));
});

test("minLeadMinutes filters out near-past slots", () => {
  const now = zonedDateTimeToUtc(DATE, "15:10", TZ);
  const slots = computeAvailableSlots({
    dateStr: DATE,
    durationMinutes: 60,
    workingHours: BASE_HOURS,
    exceptions: [],
    bookings: [],
    now,
    minLeadMinutes: 60,
    timeZone: TZ,
  });

  const labels = slots.map((s) => s.label);
  assert.ok(!labels.includes("16:00"));
  assert.ok(labels.includes("16:30"));
});
