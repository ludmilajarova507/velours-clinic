"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Plus, Save, Trash2, X } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn } from "@/lib/utils";

interface MasterOption {
  id: string;
  name: string;
}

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
  createdByRole: "ADMIN" | "MASTER";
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

const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function ScheduleManager() {
  const [masters, setMasters] = useState<MasterOption[]>([]);
  const [selectedMasterId, setSelectedMasterId] = useState("");
  const [hours, setHours] = useState<HourRow[]>([]);
  const [exceptions, setExceptions] = useState<ExceptionRow[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [exDate, setExDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  });
  const [exType, setExType] = useState<ExceptionRow["type"]>("DAY_OFF");
  const [exStart, setExStart] = useState("11:00");
  const [exEnd, setExEnd] = useState("16:00");
  const [exReason, setExReason] = useState("");

  useEffect(() => {
    fetch("/api/admin/masters", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { masters?: MasterOption[] }) => {
        const list = d.masters ?? [];
        setMasters(list);
        if (list[0]) setSelectedMasterId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const loadSchedule = useCallback(async (masterId: string) => {
    if (!masterId) return;
    const res = await fetch(`/api/admin/masters/${masterId}/schedule`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = (await res.json()) as {
        hours: HourRow[];
        exceptions: ExceptionRow[];
      };
      const merged = DISPLAY_ORDER.map(
        (dow) =>
          d.hours.find((h) => h.dayOfWeek === dow) ?? {
            dayOfWeek: dow,
            isWorking: dow !== 0,
            startTime: "10:00",
            endTime: "20:00",
            breakStart: "14:00",
            breakEnd: "15:00",
          }
      );
      setHours(merged);
      setExceptions(d.exceptions);
    }
  }, []);

  useEffect(() => {
    void loadSchedule(selectedMasterId);
  }, [selectedMasterId, loadSchedule]);

  const updateHour = (dayOfWeek: number, patch: Partial<HourRow>) => {
    setHours((prev) =>
      prev.map((h) => (h.dayOfWeek === dayOfWeek ? { ...h, ...patch } : h))
    );
  };

  const handleSaveHours = async () => {
    if (!selectedMasterId) return;
    const res = await fetch(`/api/admin/masters/${selectedMasterId}/schedule`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hours }),
    });
    if (res.ok) {
      setFeedback("Регулярный график сохранён");
    }
  };

  const handleAddException = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterId) return;
    const needsTime = exType === "CUSTOM_HOURS" || exType === "EXTRA_BREAK";
    const res = await fetch("/api/admin/exceptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        masterId: selectedMasterId,
        date: exDate,
        type: exType,
        startTime: needsTime ? exStart : null,
        endTime: needsTime ? exEnd : null,
        reason: exReason || undefined,
      }),
    });
    if (res.ok) {
      setExReason("");
      setFeedback("Исключение добавлено в график");
      await loadSchedule(selectedMasterId);
    }
  };

  const handleExceptionStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    await fetch(`/api/admin/exceptions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadSchedule(selectedMasterId);
  };

  const handleDeleteException = async (id: string) => {
    await fetch(`/api/admin/exceptions/${id}`, { method: "DELETE" });
    await loadSchedule(selectedMasterId);
  };

  const needsTime = exType === "CUSTOM_HOURS" || exType === "EXTRA_BREAK";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Редактор графика
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Расписание врачей</h1>
        </div>
        <select
          value={selectedMasterId}
          onChange={(e) => setSelectedMasterId(e.target.value)}
          className="rounded-full border border-gold/30 bg-surface px-5 py-2.5 text-sm text-ink focus:border-gold focus:outline-none"
        >
          {masters.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-xs text-gold-light">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Regular Working Hours */}
      <MetallicCard className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-ink">Регулярный график (Пн–Вс)</h2>
          <button
            type="button"
            onClick={() => void handleSaveHours()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gold px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-void"
          >
            <Save className="h-3.5 w-3.5" />
            Сохранить
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {hours.map((h) => (
            <div
              key={h.dayOfWeek}
              className="grid items-center gap-3 rounded-xl border border-gold/12 bg-white/[0.02] p-3 text-xs md:grid-cols-12"
            >
              <label className="flex items-center gap-2.5 md:col-span-3">
                <input
                  type="checkbox"
                  checked={h.isWorking}
                  onChange={(e) => updateHour(h.dayOfWeek, { isWorking: e.target.checked })}
                  className="accent-[#d8b98a]"
                />
                <span className={h.isWorking ? "text-ink font-medium" : "text-muted"}>
                  {DAY_NAMES[h.dayOfWeek]}
                </span>
              </label>

              <div className="flex items-center gap-2 md:col-span-4">
                <span className="text-muted">Смена:</span>
                <input
                  type="time"
                  disabled={!h.isWorking}
                  value={h.startTime}
                  onChange={(e) => updateHour(h.dayOfWeek, { startTime: e.target.value })}
                  className="rounded-lg border border-gold/20 bg-void px-2 py-1 font-mono text-ink disabled:opacity-40"
                />
                <span>—</span>
                <input
                  type="time"
                  disabled={!h.isWorking}
                  value={h.endTime}
                  onChange={(e) => updateHour(h.dayOfWeek, { endTime: e.target.value })}
                  className="rounded-lg border border-gold/20 bg-void px-2 py-1 font-mono text-ink disabled:opacity-40"
                />
              </div>

              <div className="flex items-center gap-2 md:col-span-5">
                <span className="text-muted">Обед:</span>
                <input
                  type="time"
                  disabled={!h.isWorking}
                  value={h.breakStart ?? ""}
                  onChange={(e) =>
                    updateHour(h.dayOfWeek, { breakStart: e.target.value || null })
                  }
                  className="rounded-lg border border-gold/20 bg-void px-2 py-1 font-mono text-ink disabled:opacity-40"
                />
                <span>—</span>
                <input
                  type="time"
                  disabled={!h.isWorking}
                  value={h.breakEnd ?? ""}
                  onChange={(e) =>
                    updateHour(h.dayOfWeek, { breakEnd: e.target.value || null })
                  }
                  className="rounded-lg border border-gold/20 bg-void px-2 py-1 font-mono text-ink disabled:opacity-40"
                />
              </div>
            </div>
          ))}
        </div>
      </MetallicCard>

      {/* Exceptions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <MetallicCard className="p-6 lg:col-span-5">
          <h2 className="font-display text-2xl text-ink">Добавить исключение</h2>
          <form onSubmit={handleAddException} className="mt-4 space-y-3 text-xs">
            <input
              type="date"
              required
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            <select
              value={exType}
              onChange={(e) => setExType(e.target.value as ExceptionRow["type"])}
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
                  value={exStart}
                  onChange={(e) => setExStart(e.target.value)}
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
                <input
                  type="time"
                  value={exEnd}
                  onChange={(e) => setExEnd(e.target.value)}
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
              </div>
            )}
            <input
              value={exReason}
              onChange={(e) => setExReason(e.target.value)}
              placeholder="Причина / комментарий"
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gold py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
            >
              <Plus className="h-4 w-4" />
              Добавить исключение
            </button>
          </form>
        </MetallicCard>

        <MetallicCard className="p-6 lg:col-span-7">
          <h2 className="font-display text-2xl text-ink">Исключения по датам</h2>
          <div className="mt-4 space-y-2.5">
            {exceptions.length === 0 ? (
              <p className="text-sm text-muted">Нет исключений для этого врача.</p>
            ) : (
              exceptions.map((ex) => (
                <div
                  key={ex.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/14 bg-white/[0.02] p-3.5 text-xs"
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

                  <div className="flex gap-1.5">
                    {ex.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleExceptionStatus(ex.id, "APPROVED")}
                          className="cursor-pointer rounded-lg border border-ok/40 p-1.5 text-ok"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExceptionStatus(ex.id, "REJECTED")}
                          className="cursor-pointer rounded-lg border border-danger/40 p-1.5 text-[#f0b4b4]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteException(ex.id)}
                      className="cursor-pointer rounded-lg border border-white/15 p-1.5 text-muted hover:text-[#f0b4b4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </MetallicCard>
      </div>
    </div>
  );
}
