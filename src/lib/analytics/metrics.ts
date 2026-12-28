import { BookingStatus, ExceptionStatus, ExceptionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  addDaysToDateString,
  dateStringToDbDate,
  dbDateToDateString,
  getClinicTimeZone,
  getDayOfWeekInTimeZone,
  parseTimeToMinutes,
  zonedDateTimeToUtc,
} from "@/lib/scheduling/timezone";

export interface AnalyticsResult {
  range: { from: string; to: string; timeZone: string; masterId: string | null };
  totals: {
    bookingsCount: number;
    completedCount: number;
    confirmedCount: number;
    pendingCount: number;
    cancelledCount: number;
    noShowCount: number;
    cancelRatePercent: number;
    noShowRatePercent: number;
    actualRevenueRub: number;
    forecastRevenueRub: number;
    utilizationPercent: number;
    uniqueClientsCount: number;
    returningClientsCount: number;
    returningClientsRatePercent: number;
  };
  topServices: Array<{
    serviceId: string;
    name: string;
    count: number;
    revenueRub: number;
  }>;
  masterUtilization: Array<{
    masterId: string;
    name: string;
    grade: string;
    bookedMinutes: number;
    availableMinutes: number;
    utilizationPercent: number;
    bookingsCount: number;
    actualRevenueRub: number;
    forecastRevenueRub: number;
  }>;
  heatmap: {
    days: string[];
    hours: number[];
    matrix: number[][]; // 7 x 11 (Mon..Sun x 10..20)
    maxCount: number;
  };
}

function getLocalWeekdayHour(date: Date, timeZone: string): { dayIdx: number; hour: number } {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(date);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 10);
  const map: Record<string, number> = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };
  return { dayIdx: map[weekday] ?? 0, hour };
}

function computeAvailableMinutesForDay(
  dateStr: string,
  hours: {
    isWorking: boolean;
    startTime: string;
    endTime: string;
    breakStart: string | null;
    breakEnd: string | null;
  } | null,
  exceptions: Array<{
    date: string;
    type: ExceptionType;
    startTime: string | null;
    endTime: string | null;
    status: ExceptionStatus;
  }>
): number {
  const dayEx = exceptions.filter(
    (ex) => ex.date === dateStr && ex.status === ExceptionStatus.APPROVED
  );
  if (
    dayEx.some(
      (ex) =>
        ex.type === ExceptionType.DAY_OFF ||
        ex.type === ExceptionType.VACATION ||
        ex.type === ExceptionType.SICK_LEAVE
    )
  ) {
    return 0;
  }

  const custom = dayEx.find(
    (ex) => ex.type === ExceptionType.CUSTOM_HOURS && ex.startTime && ex.endTime
  );
  if (!custom && (!hours || !hours.isWorking)) return 0;

  const startStr = custom?.startTime ?? hours!.startTime;
  const endStr = custom?.endTime ?? hours!.endTime;
  let total = Math.max(0, parseTimeToMinutes(endStr) - parseTimeToMinutes(startStr));

  if (hours?.breakStart && hours?.breakEnd) {
    const bStart = Math.max(parseTimeToMinutes(startStr), parseTimeToMinutes(hours.breakStart));
    const bEnd = Math.min(parseTimeToMinutes(endStr), parseTimeToMinutes(hours.breakEnd));
    if (bEnd > bStart) total -= bEnd - bStart;
  }

  for (const ex of dayEx) {
    if (ex.type === ExceptionType.EXTRA_BREAK && ex.startTime && ex.endTime) {
      const bStart = Math.max(parseTimeToMinutes(startStr), parseTimeToMinutes(ex.startTime));
      const bEnd = Math.min(parseTimeToMinutes(endStr), parseTimeToMinutes(ex.endTime));
      if (bEnd > bStart) total -= bEnd - bStart;
    }
  }

  return Math.max(0, total);
}

export async function getClinicAnalytics(params: {
  fromDateStr: string;
  toDateStr: string;
  masterId?: string | null;
}): Promise<AnalyticsResult> {
  const timeZone = getClinicTimeZone();
  const fromDateStr = params.fromDateStr;
  const toDateStr = params.toDateStr;
  const masterFilter = params.masterId || null;

  const rangeStartUtc = zonedDateTimeToUtc(fromDateStr, "00:00", timeZone);
  const rangeEndExclusiveStr = addDaysToDateString(toDateStr, 1);
  const rangeEndUtc = zonedDateTimeToUtc(rangeEndExclusiveStr, "00:00", timeZone);

  const [masters, bookings, allHours, allExceptions] = await Promise.all([
    prisma.master.findMany({
      where: masterFilter ? { id: masterFilter } : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, grade: true },
    }),
    prisma.booking.findMany({
      where: {
        startsAt: { gte: rangeStartUtc, lt: rangeEndUtc },
        ...(masterFilter ? { masterId: masterFilter } : {}),
      },
      include: {
        service: { select: { id: true, name: true } },
        master: { select: { id: true, name: true, grade: true } },
      },
    }),
    prisma.workingHours.findMany({
      where: masterFilter ? { masterId: masterFilter } : {},
    }),
    prisma.scheduleException.findMany({
      where: {
        ...(masterFilter ? { masterId: masterFilter } : {}),
        status: ExceptionStatus.APPROVED,
        date: {
          gte: dateStringToDbDate(fromDateStr),
          lte: dateStringToDbDate(toDateStr),
        },
      },
    }),
  ]);

  let completedCount = 0;
  let confirmedCount = 0;
  let pendingCount = 0;
  let cancelledCount = 0;
  let noShowCount = 0;
  let actualRevenueCents = 0;
  let forecastRevenueCents = 0;

  const serviceAgg = new Map<
    string,
    { serviceId: string; name: string; count: number; revenueCents: number }
  >();
  const masterAgg = new Map<
    string,
    {
      bookedMinutes: number;
      bookingsCount: number;
      actualRevenueCents: number;
      forecastRevenueCents: number;
    }
  >();

  for (const m of masters) {
    masterAgg.set(m.id, {
      bookedMinutes: 0,
      bookingsCount: 0,
      actualRevenueCents: 0,
      forecastRevenueCents: 0,
    });
  }

  const hoursList = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const matrix: number[][] = Array.from({ length: 7 }, () =>
    Array.from({ length: hoursList.length }, () => 0)
  );
  let maxCount = 0;

  const activeClientIds = new Set<string>();

  for (const b of bookings) {
    const mStat = masterAgg.get(b.masterId);
    if (mStat) mStat.bookingsCount += 1;

    switch (b.status) {
      case BookingStatus.COMPLETED:
        completedCount += 1;
        actualRevenueCents += b.priceCents;
        if (mStat) {
          mStat.bookedMinutes += b.durationMinutes;
          mStat.actualRevenueCents += b.priceCents;
        }
        activeClientIds.add(b.clientId);
        break;
      case BookingStatus.CONFIRMED:
        confirmedCount += 1;
        forecastRevenueCents += b.priceCents;
        if (mStat) {
          mStat.bookedMinutes += b.durationMinutes;
          mStat.forecastRevenueCents += b.priceCents;
        }
        activeClientIds.add(b.clientId);
        break;
      case BookingStatus.PENDING:
        pendingCount += 1;
        forecastRevenueCents += b.priceCents;
        if (mStat) {
          mStat.bookedMinutes += b.durationMinutes;
          mStat.forecastRevenueCents += b.priceCents;
        }
        activeClientIds.add(b.clientId);
        break;
      case BookingStatus.CANCELLED:
        cancelledCount += 1;
        break;
      case BookingStatus.NO_SHOW:
        noShowCount += 1;
        break;
    }

    if (b.status !== BookingStatus.CANCELLED && b.status !== BookingStatus.NO_SHOW) {
      const prev = serviceAgg.get(b.serviceId) ?? {
        serviceId: b.serviceId,
        name: b.service.name,
        count: 0,
        revenueCents: 0,
      };
      prev.count += 1;
      prev.revenueCents += b.priceCents;
      serviceAgg.set(b.serviceId, prev);

      const { dayIdx, hour } = getLocalWeekdayHour(b.startsAt, timeZone);
      const hourIdx = hoursList.indexOf(hour);
      if (hourIdx !== -1) {
        matrix[dayIdx][hourIdx] += 1;
        if (matrix[dayIdx][hourIdx] > maxCount) {
          maxCount = matrix[dayIdx][hourIdx];
        }
      }
    }
  }

  // Returning clients (>= 2 non-cancelled/non-no-show visits overall)
  let returningClientsCount = 0;
  const uniqueClientsCount = activeClientIds.size;
  if (uniqueClientsCount > 0) {
    const grouped = await prisma.booking.groupBy({
      by: ["clientId"],
      where: {
        clientId: { in: Array.from(activeClientIds) },
        status: {
          in: [
            BookingStatus.COMPLETED,
            BookingStatus.CONFIRMED,
            BookingStatus.PENDING,
          ],
        },
        ...(masterFilter ? { masterId: masterFilter } : {}),
      },
      _count: { _all: true },
    });
    returningClientsCount = grouped.filter((g) => g._count._all >= 2).length;
  }

  // Build day list for utilization calculation (cap at 180 days)
  const dayStrings: string[] = [];
  let cursor = fromDateStr;
  for (let i = 0; i < 180; i++) {
    dayStrings.push(cursor);
    if (cursor >= toDateStr) break;
    cursor = addDaysToDateString(cursor, 1);
  }

  let totalBookedMinutes = 0;
  let totalAvailableMinutes = 0;

  const masterUtilization = masters.map((m) => {
    const mHoursMap = new Map(
      allHours.filter((h) => h.masterId === m.id).map((h) => [h.dayOfWeek, h])
    );
    const mExceptions = allExceptions
      .filter((ex) => ex.masterId === m.id)
      .map((ex) => ({
        date: dbDateToDateString(ex.date),
        type: ex.type,
        startTime: ex.startTime,
        endTime: ex.endTime,
        status: ex.status,
      }));

    let availableMinutes = 0;
    for (const d of dayStrings) {
      const dow = getDayOfWeekInTimeZone(d);
      availableMinutes += computeAvailableMinutesForDay(
        d,
        mHoursMap.get(dow) ?? null,
        mExceptions
      );
    }

    const stat = masterAgg.get(m.id) ?? {
      bookedMinutes: 0,
      bookingsCount: 0,
      actualRevenueCents: 0,
      forecastRevenueCents: 0,
    };

    totalBookedMinutes += stat.bookedMinutes;
    totalAvailableMinutes += availableMinutes;

    return {
      masterId: m.id,
      name: m.name,
      grade: m.grade,
      bookedMinutes: stat.bookedMinutes,
      availableMinutes,
      utilizationPercent:
        availableMinutes > 0
          ? Number(Math.min(100, (stat.bookedMinutes / availableMinutes) * 100).toFixed(1))
          : 0,
      bookingsCount: stat.bookingsCount,
      actualRevenueRub: Math.round(stat.actualRevenueCents / 100),
      forecastRevenueRub: Math.round(stat.forecastRevenueCents / 100),
    };
  });

  const bookingsCount = bookings.length;
  const pct = (part: number, whole: number) =>
    whole > 0 ? Number(((part / whole) * 100).toFixed(1)) : 0;

  return {
    range: { from: fromDateStr, to: toDateStr, timeZone, masterId: masterFilter },
    totals: {
      bookingsCount,
      completedCount,
      confirmedCount,
      pendingCount,
      cancelledCount,
      noShowCount,
      cancelRatePercent: pct(cancelledCount, bookingsCount),
      noShowRatePercent: pct(noShowCount, bookingsCount),
      actualRevenueRub: Math.round(actualRevenueCents / 100),
      forecastRevenueRub: Math.round(forecastRevenueCents / 100),
      utilizationPercent: pct(totalBookedMinutes, totalAvailableMinutes),
      uniqueClientsCount,
      returningClientsCount,
      returningClientsRatePercent: pct(returningClientsCount, uniqueClientsCount),
    },
    topServices: Array.from(serviceAgg.values())
      .map((s) => ({
        serviceId: s.serviceId,
        name: s.name,
        count: s.count,
        revenueRub: Math.round(s.revenueCents / 100),
      }))
      .sort((a, b) => b.count - a.count || b.revenueRub - a.revenueRub),
    masterUtilization,
    heatmap: {
      days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
      hours: hoursList,
      matrix,
      maxCount,
    },
  };
}
