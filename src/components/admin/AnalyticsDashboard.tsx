"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarCheck,
  Loader2,
  Repeat,
  TrendingUp,
  UserX,
  XCircle,
} from "lucide-react";
import type { AnalyticsResult } from "@/lib/analytics/metrics";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn, formatPrice } from "@/lib/utils";

interface MasterOption {
  id: string;
  name: string;
}

function shiftDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function AnalyticsDashboard({
  masters,
  initialData,
}: {
  masters: MasterOption[];
  initialData: AnalyticsResult;
}) {
  const [data, setData] = useState<AnalyticsResult>(initialData);
  const [from, setFrom] = useState(initialData.range.from);
  const [to, setTo] = useState(initialData.range.to);
  const [masterId, setMasterId] = useState(initialData.range.masterId ?? "");
  const [sortServicesBy, setSortServicesBy] = useState<"count" | "revenue">("count");
  const [loading, setLoading] = useState(false);

  const loadAnalytics = useCallback(
    async (f: string, t: string, mId: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ from: f, to: t });
        if (mId) params.set("masterId", mId);
        const res = await fetch(`/api/admin/analytics?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = (await res.json()) as AnalyticsResult;
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const t = setTimeout(() => {
      if (from && to && from <= to) {
        void loadAnalytics(from, to, masterId);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [from, to, masterId, loadAnalytics]);

  const applyPreset = (daysBack: number, daysAhead: number) => {
    setFrom(shiftDate(daysBack));
    setTo(shiftDate(daysAhead));
  };

  const sortedServices = [...data.topServices].sort((a, b) =>
    sortServicesBy === "count"
      ? b.count - a.count || b.revenueRub - a.revenueRub
      : b.revenueRub - a.revenueRub || b.count - a.count
  );
  const maxServiceVal = Math.max(
    1,
    ...sortedServices.map((s) => (sortServicesBy === "count" ? s.count : s.revenueRub))
  );

  const kpis = [
    {
      label: "Всего записей",
      value: String(data.totals.bookingsCount),
      sub: `Завершено: ${data.totals.completedCount} · В плане: ${
        data.totals.confirmedCount + data.totals.pendingCount
      }`,
      icon: CalendarCheck,
    },
    {
      label: "Фактическая выручка",
      value: formatPrice(data.totals.actualRevenueRub),
      sub: "По статусу COMPLETED",
      icon: TrendingUp,
      accent: true,
    },
    {
      label: "Прогноз выручки",
      value: formatPrice(data.totals.forecastRevenueRub),
      sub: "По CONFIRMED / PENDING",
      icon: BarChart3,
    },
    {
      label: "Загрузка врачей",
      value: `${data.totals.utilizationPercent}%`,
      sub: "От доступного рабочего времени",
      icon: Activity,
    },
    {
      label: "Отмены",
      value: `${data.totals.cancelledCount} (${data.totals.cancelRatePercent}%)`,
      sub: "Доля от всех записей периода",
      icon: XCircle,
    },
    {
      label: "Неявки (NO_SHOW)",
      value: `${data.totals.noShowCount} (${data.totals.noShowRatePercent}%)`,
      sub: "Доля неявок за период",
      icon: UserX,
    },
    {
      label: "Возвращаемость",
      value: `${data.totals.returningClientsRatePercent}%`,
      sub: `${data.totals.returningClientsCount} из ${data.totals.uniqueClientsCount} клиентов (≥2 визита)`,
      icon: Repeat,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Дашборд аналитики
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">
            Показатели клиники
          </h1>
        </div>
        {loading && (
          <div className="inline-flex items-center gap-2 font-mono text-xs text-gold-light">
            <Loader2 className="h-4 w-4 animate-spin" />
            Обновление...
          </div>
        )}
      </div>

      {/* Filters */}
      <MetallicCard className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset(0, 0)}
              className="cursor-pointer rounded-full border border-gold/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ink/85 hover:border-gold hover:text-gold-light"
            >
              День
            </button>
            <button
              type="button"
              onClick={() => applyPreset(-7, 7)}
              className="cursor-pointer rounded-full border border-gold/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ink/85 hover:border-gold hover:text-gold-light"
            >
              Неделя
            </button>
            <button
              type="button"
              onClick={() => applyPreset(-30, 7)}
              className="cursor-pointer rounded-full border border-gold/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ink/85 hover:border-gold hover:text-gold-light"
            >
              Месяц
            </button>
            <button
              type="button"
              onClick={() => applyPreset(-90, 14)}
              className="cursor-pointer rounded-full border border-gold/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ink/85 hover:border-gold hover:text-gold-light"
            >
              Квартал
            </button>
          </div>

          <div className="ml-auto flex flex-wrap items-end gap-3">
            <label className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted">
              С
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 block rounded-lg border border-gold/20 bg-void px-3 py-1.5 text-xs text-ink focus:border-gold focus:outline-none"
              />
            </label>
            <label className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted">
              По
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 block rounded-lg border border-gold/20 bg-void px-3 py-1.5 text-xs text-ink focus:border-gold focus:outline-none"
              />
            </label>
            <label className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted">
              Специалист
              <select
                value={masterId}
                onChange={(e) => setMasterId(e.target.value)}
                className="mt-1 block rounded-lg border border-gold/20 bg-void px-3 py-1.5 text-xs text-ink focus:border-gold focus:outline-none"
              >
                <option value="">Все врачи</option>
                {masters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </MetallicCard>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent }) => (
          <MetallicCard key={label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                {label}
              </span>
              <Icon className="h-4 w-4 text-gold" />
            </div>
            <p
              className={cn(
                "mt-3 font-mono text-2xl font-medium",
                accent ? "text-gold-light" : "text-ink"
              )}
            >
              {value}
            </p>
            <p className="mt-1 text-[11px] text-subtle">{sub}</p>
          </MetallicCard>
        ))}
      </div>

      {/* Top Services & Master Utilization */}
      <div className="grid gap-6 lg:grid-cols-2">
        <MetallicCard className="p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl text-ink">Популярные услуги</h2>
            <div className="flex rounded-full border border-gold/20 p-0.5 text-[10px] font-mono uppercase">
              <button
                type="button"
                onClick={() => setSortServicesBy("count")}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1",
                  sortServicesBy === "count" ? "bg-gold text-void" : "text-muted"
                )}
              >
                Кол-во
              </button>
              <button
                type="button"
                onClick={() => setSortServicesBy("revenue")}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1",
                  sortServicesBy === "revenue" ? "bg-gold text-void" : "text-muted"
                )}
              >
                Выручка
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-3.5">
            {sortedServices.length === 0 ? (
              <p className="text-sm text-muted">За выбранный период нет записей.</p>
            ) : (
              sortedServices.slice(0, 8).map((srv) => {
                const rawVal =
                  sortServicesBy === "count" ? srv.count : srv.revenueRub;
                const widthPct = Math.max(6, (rawVal / maxServiceVal) * 100);
                return (
                  <div key={srv.serviceId}>
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="truncate text-ink">{srv.name}</span>
                      <span className="shrink-0 font-mono text-gold-light">
                        {srv.count} зап. · {formatPrice(srv.revenueRub)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/6">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#9f7e4f] via-[#d8b98a] to-[#efe0c6]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </MetallicCard>

        <MetallicCard className="p-6">
          <h2 className="font-display text-2xl text-ink">Загрузка врачей</h2>
          <div className="mt-5 space-y-4">
            {data.masterUtilization.map((m) => (
              <div
                key={m.masterId}
                className="rounded-xl border border-gold/12 bg-white/[0.02] p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{m.name}</p>
                    <p className="text-[11px] text-muted">{m.grade}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-base text-gold-light">{m.utilizationPercent}%</p>
                    <p className="text-[10px] text-subtle">
                      {(m.bookedMinutes / 60).toFixed(1)} ч /{" "}
                      {(m.availableMinutes / 60).toFixed(0)} ч
                    </p>
                  </div>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/6">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6]"
                    style={{ width: `${Math.min(100, m.utilizationPercent)}%` }}
                  />
                </div>
                <div className="mt-2.5 flex justify-between font-mono text-[10px] text-muted">
                  <span>Записей: {m.bookingsCount}</span>
                  <span>
                    Факт: {formatPrice(m.actualRevenueRub)} · Прогноз:{" "}
                    {formatPrice(m.forecastRevenueRub)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </MetallicCard>
      </div>

      {/* Heatmap */}
      <MetallicCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-ink">
              Тепловая карта загрузки
            </h2>
            <p className="text-xs text-muted">
              Распределение записей по дням недели и часам (часовой пояс клиники)
            </p>
          </div>
          <span className="font-mono text-[11px] text-gold-light">
            Максимум в ячейке: {data.heatmap.maxCount}
          </span>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-1.5">
            <thead>
              <tr>
                <th className="w-14 text-left font-mono text-[10px] font-normal text-muted">
                  День
                </th>
                {data.heatmap.hours.map((h) => (
                  <th
                    key={h}
                    className="font-mono text-[10px] font-normal text-muted"
                  >
                    {h}:00
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.heatmap.days.map((dayLabel, dIdx) => (
                <tr key={dayLabel}>
                  <td className="font-mono text-xs text-ink/90">{dayLabel}</td>
                  {data.heatmap.matrix[dIdx].map((count, hIdx) => {
                    const intensity =
                      data.heatmap.maxCount > 0
                        ? count / data.heatmap.maxCount
                        : 0;
                    const bgAlpha = count === 0 ? 0.03 : 0.16 + intensity * 0.72;
                    return (
                      <td
                        key={`${dIdx}-${hIdx}`}
                        title={`${dayLabel} ${data.heatmap.hours[hIdx]}:00 — ${count} записей`}
                        className={cn(
                          "h-9 rounded-md border border-white/5 text-center font-mono text-[11px] transition-colors",
                          intensity > 0.55 ? "text-void font-semibold" : "text-ink/80"
                        )}
                        style={{
                          backgroundColor: `rgba(216, 185, 138, ${bgAlpha.toFixed(2)})`,
                        }}
                      >
                        {count > 0 ? count : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </MetallicCard>
    </div>
  );
}
