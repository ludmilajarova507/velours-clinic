import { BookingStatus, ExceptionStatus, ExceptionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  addDaysToDateString,
  dateStringToDbDate,
  dbDateToDateString,
  formatShortDateInZone,
  formatTimeInZone,
  getClinicDateString,
  getClinicTimeZone,
  getDayOfWeekInTimeZone,
  parseTimeToMinutes,
  zonedDateTimeToUtc,
} from "./timezone";

export const DEFAULT_SLOT_STEP_MINUTES = 30;
export const DEFAULT_MIN_LEAD_MINUTES = 60;

export interface TimeSlot {
  start: string;
  end: string;
  label: string;
}

export interface DaySlots {
  date: string;
  slots: TimeSlot[];
}

export interface WorkingHoursInput {
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

export interface ScheduleExceptionInput {
  date: string; // YYYY-MM-DD
  type: ExceptionType;
  startTime: string | null;
  endTime: string | null;
  status: ExceptionStatus;
}

export interface ActiveBookingInterval {
  startsAt: Date;
  endsAt: Date;
}

interface ComputeSlotsParams {
  dateStr: string;
  durationMinutes: number;
  workingHours: WorkingHoursInput | null;
  exceptions: ScheduleExceptionInput[];
  bookings: ActiveBookingInterval[];
  now?: Date;
  minLeadMinutes?: number;
  stepMinutes?: number;
  timeZone?: string;
}

function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function formatMinutesLabel(minutesFromMidnight: number): string {
  const hh = String(Math.floor(minutesFromMidnight / 60)).padStart(2, "0");
  const mm = String(minutesFromMidnight % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function computeAvailableSlots({
  dateStr,
  durationMinutes,
  workingHours,
  exceptions,
  bookings,
  now = new Date(),
  minLeadMinutes = DEFAULT_MIN_LEAD_MINUTES,
  stepMinutes = DEFAULT_SLOT_STEP_MINUTES,
  timeZone = getClinicTimeZone(),
}: ComputeSlotsParams): TimeSlot[] {
  if (durationMinutes <= 0 || stepMinutes <= 0) return [];

  const approvedExceptions = exceptions.filter(
    (ex) => ex.date === dateStr && ex.status === ExceptionStatus.APPROVED
  );

  // Full-day blocking exceptions always take precedence
  const hasFullDayOff = approvedExceptions.some(
    (ex) =>
      ex.type === ExceptionType.DAY_OFF ||
      ex.type === ExceptionType.VACATION ||
      ex.type === ExceptionType.SICK_LEAVE
  );
  if (hasFullDayOff) return [];

  const customHours = approvedExceptions.find(
    (ex) =>
      ex.type === ExceptionType.CUSTOM_HOURS && ex.startTime && ex.endTime
  );

  let workStartStr: string;
  let workEndStr: string;
  let breakStartStr: string | null = null;
  let breakEndStr: string | null = null;

  if (customHours && customHours.startTime && customHours.endTime) {
    workStartStr = customHours.startTime;
    workEndStr = customHours.endTime;
    // Keep regular break only if it fits inside custom shift and regular day exists
    if (workingHours?.breakStart && workingHours?.breakEnd) {
      breakStartStr = workingHours.breakStart;
      breakEndStr = workingHours.breakEnd;
    }
  } else {
    if (!workingHours || !workingHours.isWorking) return [];
    workStartStr = workingHours.startTime;
    workEndStr = workingHours.endTime;
    breakStartStr = workingHours.breakStart;
    breakEndStr = workingHours.breakEnd;
  }

  const workStartMin = parseTimeToMinutes(workStartStr);
  const workEndMin = parseTimeToMinutes(workEndStr);
  if (workEndMin <= workStartMin) return [];

  const blockedIntervals: Array<[number, number]> = [];

  if (breakStartStr && breakEndStr) {
    const bStart = zonedDateTimeToUtc(dateStr, breakStartStr, timeZone).getTime();
    const bEnd = zonedDateTimeToUtc(dateStr, breakEndStr, timeZone).getTime();
    if (bEnd > bStart) blockedIntervals.push([bStart, bEnd]);
  }

  for (const ex of approvedExceptions) {
    if (ex.type === ExceptionType.EXTRA_BREAK && ex.startTime && ex.endTime) {
      const bStart = zonedDateTimeToUtc(dateStr, ex.startTime, timeZone).getTime();
      const bEnd = zonedDateTimeToUtc(dateStr, ex.endTime, timeZone).getTime();
      if (bEnd > bStart) blockedIntervals.push([bStart, bEnd]);
    }
  }

  for (const b of bookings) {
    blockedIntervals.push([b.startsAt.getTime(), b.endsAt.getTime()]);
  }

  const minAllowedStartMs = now.getTime() + minLeadMinutes * 60_000;
  const slots: TimeSlot[] = [];

  for (
    let cursorMin = workStartMin;
    cursorMin + durationMinutes <= workEndMin;
    cursorMin += stepMinutes
  ) {
    const label = formatMinutesLabel(cursorMin);
    const startUtc = zonedDateTimeToUtc(dateStr, label, timeZone);
    const startMs = startUtc.getTime();
    const endMs = startMs + durationMinutes * 60_000;

    if (startMs < minAllowedStartMs) continue;

    const hasConflict = blockedIntervals.some(([bStart, bEnd]) =>
      intervalsOverlap(startMs, endMs, bStart, bEnd)
    );
    if (hasConflict) continue;

    slots.push({
      start: startUtc.toISOString(),
      end: new Date(endMs).toISOString(),
      label,
    });
  }

  return slots;
}

export async function getAvailableSlotsForMaster(params: {
  masterId: string;
  dateStr: string;
  durationMinutes: number;
  minLeadMinutes?: number;
  stepMinutes?: number;
  excludeBookingId?: string;
}): Promise<TimeSlot[]> {
  const {
    masterId,
    dateStr,
    durationMinutes,
    minLeadMinutes = DEFAULT_MIN_LEAD_MINUTES,
    stepMinutes = DEFAULT_SLOT_STEP_MINUTES,
    excludeBookingId,
  } = params;

  const timeZone = getClinicTimeZone();
  const dayOfWeek = getDayOfWeekInTimeZone(dateStr);
  const dayStartUtc = zonedDateTimeToUtc(dateStr, "00:00", timeZone);
  const nextDayStr = addDaysToDateString(dateStr, 1);
  const dayEndUtc = zonedDateTimeToUtc(nextDayStr, "00:00", timeZone);

  const [workingHours, exceptions, bookings] = await Promise.all([
    prisma.workingHours.findUnique({
      where: { masterId_dayOfWeek: { masterId, dayOfWeek } },
      select: {
        dayOfWeek: true,
        isWorking: true,
        startTime: true,
        endTime: true,
        breakStart: true,
        breakEnd: true,
      },
    }),
    prisma.scheduleException.findMany({
      where: {
        masterId,
        date: dateStringToDbDate(dateStr),
        status: ExceptionStatus.APPROVED,
      },
      select: {
        date: true,
        type: true,
        startTime: true,
        endTime: true,
        status: true,
      },
    }),
    prisma.booking.findMany({
      where: {
        masterId,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        startsAt: { lt: dayEndUtc },
        endsAt: { gt: dayStartUtc },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
      select: {
        startsAt: true,
        endsAt: true,
      },
    }),
  ]);

  return computeAvailableSlots({
    dateStr,
    durationMinutes,
    workingHours,
    exceptions: exceptions.map((ex) => ({
      date: dbDateToDateString(ex.date),
      type: ex.type,
      startTime: ex.startTime,
      endTime: ex.endTime,
      status: ex.status,
    })),
    bookings,
    minLeadMinutes,
    stepMinutes,
    timeZone,
  });
}

export async function getUpcomingSlotsForMaster(params: {
  masterId: string;
  durationMinutes: number;
  daysAhead?: number;
  minLeadMinutes?: number;
  stepMinutes?: number;
}): Promise<DaySlots[]> {
  const {
    masterId,
    durationMinutes,
    daysAhead = 5,
    minLeadMinutes = DEFAULT_MIN_LEAD_MINUTES,
    stepMinutes = DEFAULT_SLOT_STEP_MINUTES,
  } = params;

  const timeZone = getClinicTimeZone();
  const now = new Date();
  const startDateStr = getClinicDateString(now, timeZone);
  const endDateStr = addDaysToDateString(startDateStr, daysAhead);

  const rangeStartUtc = zonedDateTimeToUtc(startDateStr, "00:00", timeZone);
  const rangeEndUtc = zonedDateTimeToUtc(endDateStr, "00:00", timeZone);

  const [hoursList, exceptions, bookings] = await Promise.all([
    prisma.workingHours.findMany({
      where: { masterId },
      select: {
        dayOfWeek: true,
        isWorking: true,
        startTime: true,
        endTime: true,
        breakStart: true,
        breakEnd: true,
      },
    }),
    prisma.scheduleException.findMany({
      where: {
        masterId,
        status: ExceptionStatus.APPROVED,
        date: {
          gte: dateStringToDbDate(startDateStr),
          lt: dateStringToDbDate(endDateStr),
        },
      },
      select: {
        date: true,
        type: true,
        startTime: true,
        endTime: true,
        status: true,
      },
    }),
    prisma.booking.findMany({
      where: {
        masterId,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        startsAt: { lt: rangeEndUtc },
        endsAt: { gt: rangeStartUtc },
      },
      select: {
        startsAt: true,
        endsAt: true,
      },
    }),
  ]);

  const hoursMap = new Map<number, WorkingHoursInput>();
  for (const h of hoursList) {
    hoursMap.set(h.dayOfWeek, h);
  }

  const formattedExceptions: ScheduleExceptionInput[] = exceptions.map((ex) => ({
    date: dbDateToDateString(ex.date),
    type: ex.type,
    startTime: ex.startTime,
    endTime: ex.endTime,
    status: ex.status,
  }));

  const result: DaySlots[] = [];
  for (let i = 0; i < daysAhead; i++) {
    const dateStr = addDaysToDateString(startDateStr, i);
    const dayOfWeek = getDayOfWeekInTimeZone(dateStr);
    const slots = computeAvailableSlots({
      dateStr,
      durationMinutes,
      workingHours: hoursMap.get(dayOfWeek) ?? null,
      exceptions: formattedExceptions,
      bookings,
      now,
      minLeadMinutes,
      stepMinutes,
      timeZone,
    });
    result.push({ date: dateStr, slots });
  }

  return result;
}

export async function getNearestSlotLabelsForMasters(
  masterIds: string[],
  defaultDurationMinutes = 45,
  daysAhead = 7
): Promise<Map<string, string>> {
  const labels = new Map<string, string>();
  if (masterIds.length === 0) return labels;

  const timeZone = getClinicTimeZone();
  const now = new Date();
  const todayStr = getClinicDateString(now, timeZone);
  const tomorrowStr = addDaysToDateString(todayStr, 1);
  const endDateStr = addDaysToDateString(todayStr, daysAhead);

  const rangeStartUtc = zonedDateTimeToUtc(todayStr, "00:00", timeZone);
  const rangeEndUtc = zonedDateTimeToUtc(endDateStr, "00:00", timeZone);

  const [allHours, allExceptions, allBookings] = await Promise.all([
    prisma.workingHours.findMany({
      where: { masterId: { in: masterIds } },
      select: {
        masterId: true,
        dayOfWeek: true,
        isWorking: true,
        startTime: true,
        endTime: true,
        breakStart: true,
        breakEnd: true,
      },
    }),
    prisma.scheduleException.findMany({
      where: {
        masterId: { in: masterIds },
        status: ExceptionStatus.APPROVED,
        date: {
          gte: dateStringToDbDate(todayStr),
          lt: dateStringToDbDate(endDateStr),
        },
      },
      select: {
        masterId: true,
        date: true,
        type: true,
        startTime: true,
        endTime: true,
        status: true,
      },
    }),
    prisma.booking.findMany({
      where: {
        masterId: { in: masterIds },
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        startsAt: { lt: rangeEndUtc },
        endsAt: { gt: rangeStartUtc },
      },
      select: {
        masterId: true,
        startsAt: true,
        endsAt: true,
      },
    }),
  ]);

  for (const masterId of masterIds) {
    const hoursMap = new Map<number, WorkingHoursInput>();
    for (const h of allHours) {
      if (h.masterId === masterId) hoursMap.set(h.dayOfWeek, h);
    }

    const exList: ScheduleExceptionInput[] = allExceptions
      .filter((ex) => ex.masterId === masterId)
      .map((ex) => ({
        date: dbDateToDateString(ex.date),
        type: ex.type,
        startTime: ex.startTime,
        endTime: ex.endTime,
        status: ex.status,
      }));

    const bookingList: ActiveBookingInterval[] = allBookings
      .filter((b) => b.masterId === masterId)
      .map((b) => ({ startsAt: b.startsAt, endsAt: b.endsAt }));

    let foundLabel = "По запросу";
    for (let i = 0; i < daysAhead; i++) {
      const dateStr = addDaysToDateString(todayStr, i);
      const dayOfWeek = getDayOfWeekInTimeZone(dateStr);
      const slots = computeAvailableSlots({
        dateStr,
        durationMinutes: defaultDurationMinutes,
        workingHours: hoursMap.get(dayOfWeek) ?? null,
        exceptions: exList,
        bookings: bookingList,
        now,
        minLeadMinutes: DEFAULT_MIN_LEAD_MINUTES,
        stepMinutes: DEFAULT_SLOT_STEP_MINUTES,
        timeZone,
      });

      if (slots.length > 0) {
        const first = slots[0];
        const timeStr = formatTimeInZone(new Date(first.start), timeZone);
        if (dateStr === todayStr) {
          foundLabel = `Сегодня, ${timeStr}`;
        } else if (dateStr === tomorrowStr) {
          foundLabel = `Завтра, ${timeStr}`;
        } else {
          foundLabel = `${formatShortDateInZone(dateStr, timeZone)}, ${timeStr}`;
        }
        break;
      }
    }

    labels.set(masterId, foundLabel);
  }

  return labels;
}
