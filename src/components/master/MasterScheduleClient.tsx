"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn } from "@/lib/utils";

interface HourRow {
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

interface ExceptionRow {
  id: string;
  date: string;
  type: "DAY_OFF" | "VACATION" | "SICK_LEAVE" | "CUSTOM_HOURS" | "EXTRA_BREAK";
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
  status: "APPROVED" | "PENDING" | "REJECTED";
}

const DAY_NAMES: Record<number, string> = {
  1: "Понедельник",
  2: "Вторник",
  3: "Среда",
  4: "Четверг",
  5: "Пятница",
  6: "Суббота",
  0: "Воскресенье",
};

const EX_LABELS: Record<ExceptionRow["type"], string> = {
  DAY_OFF: "Выходной",
  VACATION: "Отпуск",
  SICK_LEAVE: "Больничный",
  CUSTOM_HOURS: "Разовые часы",
  EXTRA_BREAK: "Доп. перерыв",
};

export function MasterScheduleClient() {
  const [hours, setHours] = useState<HourRow[]>([]);
  const [exceptions, setExceptions] = useState<ExceptionRow[]>([]);
  const [date, setDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  });
  const [type, setType] = useState<ExceptionRow["type"]>("DAY_OFF");
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("14:00");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/master/schedule", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as {
        hours: HourRow[];
        exceptions: ExceptionRow[];
      };
      setHours(d.hours);
      setExceptions(d.exceptions);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const needsTime = type === "CUSTOM_HOURS" || type === "EXTRA_BREAK";
    const res = await fetch("/api/master/exceptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        type,
        startTime: needsTime ? startTime : null,
        endTime: needsTime ? endTime : null,
        reason: reason || undefined,
      }),
    });
    if (res.ok) {
      setReason("");
      setMessage("Запрос отправлен администратору на согласование.");
      await loadData();
    }
  };

  const cancelPending = async (id: string) => {
    await fetch(`/api/master/exceptions?id=${id}`, { method: "DELETE" });
    await loadData();
  };

  const ordered = [1, 2, 3, 4, 5, 6, 0]
    .map((d) => hours.find((h) => h.dayOfWeek === d))
    .filter((x): x is HourRow => Boolean(x));

  const needsTime = type === "CUSTOM_HOURS" || type === "EXTRA_BREAK";

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
          Мой график
        </p>
        <h1 className="mt-1 font-display text-4xl text-ink">
          Расписание и исключения
        </h1>
      </div>

      <MetallicCard className="p-6">
        <h2 className="font-display text-2xl text-ink">Регулярные рабочие часы</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {ordered.map((h) => (
            <div
              key={h.dayOfWeek}
              className={cn(
                "rounded-xl border p-3.5 text-xs",
                h.isWorking
                  ? "border-gold/18 bg-white/[0.02]"
                  : "border-white/8 bg-void/40 opacity-60"
              )}
            >
              <p className="font-medium text-ink">{DAY_NAMES[h.dayOfWeek]}</p>
              {h.isWorking ? (
                <>
                  <p className="mt-1.5 font-mono text-gold-light">
                    {h.startTime} — {h.endTime}
                  </p>
                  {h.breakStart && h.breakEnd && (
                    <p className="mt-0.5 font-mono text-[10px] text-muted">
                      Обед: {h.breakStart}–{h.breakEnd}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-1.5 font-mono text-[11px] text-subtle">Выходной</p>
              )}
            </div>
          ))}
        </div>
      </MetallicCard>

      <div className="grid gap-6 lg:grid-cols-12">
        <MetallicCard className="p-6 lg:col-span-5">
          <h2 className="font-display text-2xl text-ink">Запросить исключение</h2>
          <p className="mt-1 text-xs text-muted">
            Запрос получит статус PENDING и вступит в силу после одобрения администратором.
          </p>
          <form onSubmit={submitRequest} className="mt-4 space-y-3 text-xs">
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ExceptionRow["type"])}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            >
              {Object.entries(EX_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            {needsTime && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
              </div>
            )}
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Комментарий / причина"
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            {message && <p className="text-gold-light">{message}</p>}
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gold py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
            >
              <Plus className="h-4 w-4" />
              Отправить запрос
            </button>
          </form>
        </MetallicCard>

        <MetallicCard className="p-6 lg:col-span-7">
          <h2 className="font-display text-2xl text-ink">Мои исключения</h2>
          <div className="mt-4 space-y-2.5">
            {exceptions.length === 0 ? (
              <p className="text-sm text-muted">Исключений пока нет.</p>
            ) : (
              exceptions.map((ex) => (
                <div
                  key={ex.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/12 bg-white/[0.02] p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-ink">{ex.date}</span>
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[10px] text-gold-light">
                        {EX_LABELS[ex.type]}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                          ex.status === "APPROVED"
                            ? "border-ok/40 text-ok"
                            : ex.status === "PENDING"
                              ? "border-warn/40 text-[#f2d6a8]"
                              : "border-danger/40 text-[#f0b4b4]"
                        )}
                      >
                        {ex.status}
                      </span>
                    </div>
                    <p className="mt-1 text-muted">
                      {ex.startTime && ex.endTime ? `${ex.startTime}–${ex.endTime} · ` : ""}
                      {ex.reason || "Без комментария"}
                    </p>
                  </div>
                  {ex.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => void cancelPending(ex.id)}
                      className="cursor-pointer rounded-lg border border-white/15 p-1.5 text-muted hover:text-[#f0b4b4]"
                      title="Отменить запрос"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </MetallicCard>
      </div>
    </div>
  );
}
