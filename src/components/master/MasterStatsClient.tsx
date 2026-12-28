"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Repeat, Star, TrendingUp } from "lucide-react";
import type { AnalyticsResult } from "@/lib/analytics/metrics";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { formatPrice } from "@/lib/utils";

interface ReviewItem {
  id: string;
  authorName: string;
  serviceName: string | null;
  rating: number;
  comment: string;
  adminReply: string | null;
  isPublished: boolean;
  createdAt: string;
}

interface StatsResponse {
  analytics: AnalyticsResult;
  rating: number;
  reviewsCount: number;
  reviews: ReviewItem[];
}

export function MasterStatsClient() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [daysBack, setDaysBack] = useState(30);

  const loadStats = useCallback(async (back: number) => {
    const now = new Date();
    const from = new Date(now);
    from.setDate(now.getDate() - back);
    const to = new Date(now);
    to.setDate(now.getDate() + 7);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;

    const res = await fetch(`/api/master/stats?from=${fmt(from)}&to=${fmt(to)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      setData((await res.json()) as StatsResponse);
    }
  }, []);

  useEffect(() => {
    void loadStats(daysBack);
  }, [daysBack, loadStats]);

  if (!data) return <p className="text-sm text-muted">Загрузка статистики...</p>;

  const t = data.analytics.totals;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Личные показатели
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">
            Статистика и отзывы
          </h1>
        </div>
        <div className="flex gap-2">
          {[
            { d: 7, l: "7 дней" },
            { d: 30, l: "30 дней" },
            { d: 90, l: "90 дней" },
          ].map(({ d, l }) => (
            <button
              key={d}
              type="button"
              onClick={() => setDaysBack(d)}
              className={
                daysBack === d
                  ? "cursor-pointer rounded-full border border-gold bg-gold px-4 py-1.5 text-xs font-semibold text-void"
                  : "cursor-pointer rounded-full border border-gold/20 px-4 py-1.5 text-xs text-muted hover:text-ink"
              }
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetallicCard className="p-5">
          <CalendarCheck className="h-4 w-4 text-gold" />
          <p className="mt-3 font-mono text-2xl text-ink">{t.bookingsCount}</p>
          <p className="text-[11px] text-muted">
            Завершено: {t.completedCount} · В плане: {t.confirmedCount + t.pendingCount}
          </p>
        </MetallicCard>
        <MetallicCard className="p-5">
          <TrendingUp className="h-4 w-4 text-gold" />
          <p className="mt-3 font-mono text-2xl text-gold-light">
            {formatPrice(t.actualRevenueRub)}
          </p>
          <p className="text-[11px] text-muted">
            Прогноз: {formatPrice(t.forecastRevenueRub)}
          </p>
        </MetallicCard>
        <MetallicCard className="p-5">
          <Repeat className="h-4 w-4 text-gold" />
          <p className="mt-3 font-mono text-2xl text-ink">
            {t.returningClientsRatePercent}%
          </p>
          <p className="text-[11px] text-muted">
            Возвращаемость ({t.returningClientsCount}/{t.uniqueClientsCount})
          </p>
        </MetallicCard>
        <MetallicCard className="p-5">
          <Star className="h-4 w-4 fill-gold text-gold" />
          <p className="mt-3 font-mono text-2xl text-gold-light">
            {data.rating.toFixed(2)}
          </p>
          <p className="text-[11px] text-muted">Отзывов: {data.reviewsCount}</p>
        </MetallicCard>
      </div>

      <MetallicCard className="p-6">
        <h2 className="font-display text-2xl text-ink">Мои отзывы</h2>
        <div className="mt-4 space-y-3">
          {data.reviews.length === 0 ? (
            <p className="text-sm text-muted">Пока нет отзывов.</p>
          ) : (
            data.reviews.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-gold/12 bg-white/[0.02] p-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">{r.authorName}</span>
                    <span className="font-mono text-gold-light">
                      {"★".repeat(r.rating)}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-muted">
                    {r.isPublished ? "Опубликован" : "На модерации"}
                  </span>
                </div>
                <p className="mt-2 leading-relaxed text-ink/90">«{r.comment}»</p>
                {r.adminReply && (
                  <p className="mt-2 border-l border-gold/35 pl-3 text-[11px] text-muted">
                    Ответ клиники: {r.adminReply}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </MetallicCard>
    </div>
  );
}
