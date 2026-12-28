import React from "react";
import { prisma } from "@/lib/prisma";
import { getClinicAnalytics } from "@/lib/analytics/metrics";
import {
  addDaysToDateString,
  getClinicDateString,
  getClinicTimeZone,
} from "@/lib/scheduling/timezone";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const tz = getClinicTimeZone();
  const todayStr = getClinicDateString(new Date(), tz);
  const from = addDaysToDateString(todayStr, -30);
  const to = addDaysToDateString(todayStr, 7);

  const [masters, initialData] = await Promise.all([
    prisma.master.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    getClinicAnalytics({ fromDateStr: from, toDateStr: to }),
  ]);

  return <AnalyticsDashboard masters={masters} initialData={initialData} />;
}
