"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarPlus,
  Check,
  Clock,
  Loader2,
  Search,
  Send,
  UserX,
  X,
  XCircle,
} from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn, formatDuration, formatPhone, formatPrice } from "@/lib/utils";
import type { TimeSlot } from "@/lib/scheduling/slots";

interface BookingRow {
  id: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  priceRub: number;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  source: "WEB" | "TELEGRAM_MINIAPP" | "ADMIN";
  comment: string | null;
  linkToken: string;
  master: { id: string; name: string; slug: string };
  service: { id: string; name: string; slug: string };
  client: { id: string; name: string; phone: string; telegramLinked: boolean };
}

interface MasterOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface ServiceOption {
  id: string;
  name: string;
  durationMinutes: number;
  priceRub: number;
  masterIds: string[];
}

const STATUS_META: Record<
  BookingRow["status"],
  { label: string; className: string }
> = {
  PENDING: {
    label: "Ожидает",
    className: "border-warn/40 bg-warn/12 text-[#f2d6a8]",
  },
  CONFIRMED: {
    label: "Подтверждена",
    className: "border-gold/40 bg-gold/12 text-gold-light",
  },
  COMPLETED: {
    label: "Завершена",
    className: "border-ok/40 bg-ok/12 text-ok",
  },
  CANCELLED: {
    label: "Отменена",
    className: "border-white/15 bg-white/5 text-muted",
  },
  NO_SHOW: {
    label: "Неявка",
    className: "border-danger/40 bg-danger/12 text-[#f0b4b4]",
  },
};

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function BookingsManager() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [masters, setMasters] = useState<MasterOption[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [filterMaster, setFilterMaster] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grouped">("table");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newServiceId, setNewServiceId] = useState("");
  const [newMasterId, setNewMasterId] = useState("");
  const [newDate, setNewDate] = useState(todayIso());
  const [newSlots, setNewSlots] = useState<TimeSlot[]>([]);
  const [newSlotStart, setNewSlotStart] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("+7 ");
  const [newComment, setNewComment] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRow | null>(null);
  const [resDate, setResDate] = useState(todayIso());
  const [resSlots, setResSlots] = useState<TimeSlot[]>([]);
  const [resSlotStart, setResSlotStart] = useState("");
  const [resError, setResError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterFrom) params.set("from", filterFrom);
      if (filterTo) params.set("to", filterTo);
      if (filterMaster) params.set("masterId", filterMaster);
      if (filterStatus) params.set("status", filterStatus);
      if (query.trim()) params.set("q", query.trim());

      const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          bookings: BookingRow[];
          masters: MasterOption[];
          services: ServiceOption[];
        };
        setBookings(data.bookings);
        setMasters(data.masters);
        setServices(data.services);
        if (!newServiceId && data.services[0]) setNewServiceId(data.services[0].id);
        if (!newMasterId && data.masters[0]) setNewMasterId(data.masters[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [filterFrom, filterTo, filterMaster, filterStatus, query, newServiceId, newMasterId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadBookings();
    }, 150);
    return () => clearTimeout(t);
  }, [loadBookings]);

  useEffect(() => {
    if (!createOpen || !newMasterId || !newServiceId || !newDate) return;
    fetch(
      `/api/availability?masterId=${newMasterId}&serviceId=${newServiceId}&date=${newDate}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d: { slots?: TimeSlot[] }) => {
        setNewSlots(d.slots ?? []);
        setNewSlotStart(d.slots?.[0]?.start ?? "");
      })
      .catch(() => setNewSlots([]));
  }, [createOpen, newMasterId, newServiceId, newDate]);

  useEffect(() => {
    if (!rescheduleTarget || !resDate) return;
    fetch(
      `/api/availability?masterId=${rescheduleTarget.master.id}&serviceId=${rescheduleTarget.service.id}&date=${resDate}&excludeBookingId=${rescheduleTarget.id}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d: { slots?: TimeSlot[] }) => {
        setResSlots(d.slots ?? []);
        setResSlotStart(d.slots?.[0]?.start ?? "");
      })
      .catch(() => setResSlots([]));
  }, [rescheduleTarget, resDate]);

  const handleAction = async (
    bookingId: string,
    payload: Record<string, unknown>,
    okMsg: string
  ) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string; availableSlots?: TimeSlot[] };
    if (!res.ok) {
      if (res.status === 409 && rescheduleTarget) {
        setResError(data.error ?? "Слот занят");
        setResSlots(data.availableSlots ?? []);
        return;
      }
      setFeedback(data.error ?? "Ошибка обновления");
      return;
    }
    setFeedback(okMsg);
    setRescheduleTarget(null);
    await loadBookings();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!newSlotStart) {
      setCreateError("Выберите свободное время");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          masterId: newMasterId,
          serviceId: newServiceId,
          startsAt: newSlotStart,
          clientName: newClientName,
          clientPhone: newClientPhone,
          comment: newComment || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string; availableSlots?: TimeSlot[] };
      if (res.status === 409) {
        setCreateError(data.error ?? "Слот только что заняли");
        setNewSlots(data.availableSlots ?? []);
        setNewSlotStart("");
        return;
      }
      if (!res.ok) {
        setCreateError(data.error ?? "Не удалось создать запись");
        return;
      }
      setCreateOpen(false);
      setNewClientName("");
      setNewClientPhone("+7 ");
      setNewComment("");
      setFeedback("Запись успешно создана");
      await loadBookings();
    } finally {
      setCreating(false);
    }
  };

  const groupedByDay = bookings.reduce<Record<string, BookingRow[]>>((acc, b) => {
    const key = new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      weekday: "short",
      timeZone: "Europe/Moscow",
    }).format(new Date(b.startsAt));
    (acc[key] ??= []).push(b);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Расписание и визиты
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Управление записями</h1>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
        >
          <CalendarPlus className="h-4 w-4" />
          Новая запись
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-xs text-gold-light">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Filters */}
      <MetallicCard className="p-4">
        <div className="grid gap-3 md:grid-cols-6">
          <label className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold/70" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Клиент, телефон, услуга..."
              className="w-full rounded-lg border border-gold/20 bg-void py-2 pl-9 pr-3 text-xs text-ink focus:border-gold focus:outline-none"
            />
          </label>
          <select
            value={filterMaster}
            onChange={(e) => setFilterMaster(e.target.value)}
            className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none"
          >
            <option value="">Все врачи</option>
            {masters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none"
          >
            <option value="">Все статусы</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
            className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none"
          />
          <input
            type="date"
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
            className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none"
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-[11px] text-muted">
            Найдено записей: {bookings.length}
          </span>
          <div className="flex rounded-full border border-gold/20 p-0.5 font-mono text-[10px] uppercase">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "cursor-pointer rounded-full px-3 py-1",
                viewMode === "table" ? "bg-gold text-void" : "text-muted"
              )}
            >
              Таблица
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grouped")}
              className={cn(
                "cursor-pointer rounded-full px-3 py-1",
                viewMode === "grouped" ? "bg-gold text-void" : "text-muted"
              )}
            >
              По дням
            </button>
          </div>
        </div>
      </MetallicCard>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-gold" />
          Загрузка записей...
        </div>
      ) : viewMode === "table" ? (
        <MetallicCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-gold/14 bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.14em] text-gold">
                <tr>
                  <th className="px-4 py-3">Дата / время</th>
                  <th className="px-4 py-3">Клиент</th>
                  <th className="px-4 py-3">Процедура</th>
                  <th className="px-4 py-3">Врач</th>
                  <th className="px-4 py-3">Сумма</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {bookings.map((b) => {
                  const meta = STATUS_META[b.status];
                  const active = b.status === "PENDING" || b.status === "CONFIRMED";
                  return (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono whitespace-nowrap">
                        {new Intl.DateTimeFormat("ru-RU", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Europe/Moscow",
                        }).format(new Date(b.startsAt))}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-medium text-ink">
                          <span>{b.client.name}</span>
                          {b.client.telegramLinked && (
                            <span title="Привязан Telegram">
                              <Send className="h-3 w-3 text-gold" />
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-muted">
                          +{b.client.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">{b.service.name}</p>
                        <p className="font-mono text-[10px] text-muted">
                          {formatDuration(b.durationMinutes)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-ink/90">{b.master.name}</td>
                      <td className="px-4 py-3 font-mono text-gold-light">
                        {formatPrice(b.priceRub)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px]",
                            meta.className
                          )}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          {active && (
                            <>
                              <button
                                type="button"
                                title="Завершить визит"
                                onClick={() =>
                                  void handleAction(
                                    b.id,
                                    { action: "status", status: "COMPLETED" },
                                    "Запись переведена в COMPLETED"
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-ok/35 bg-ok/10 p-1.5 text-ok hover:bg-ok/20"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Неявка (NO_SHOW)"
                                onClick={() =>
                                  void handleAction(
                                    b.id,
                                    { action: "status", status: "NO_SHOW" },
                                    "Отмечена неявка (NO_SHOW)"
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-danger/35 bg-danger/10 p-1.5 text-[#f0b4b4] hover:bg-danger/20"
                              >
                                <UserX className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Перенести"
                                onClick={() => {
                                  setRescheduleTarget(b);
                                  setResError(null);
                                  setResDate(todayIso());
                                }}
                                className="cursor-pointer rounded-lg border border-gold/30 bg-gold/10 p-1.5 text-gold-light hover:bg-gold/20"
                              >
                                <Clock className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Отменить"
                                onClick={() =>
                                  void handleAction(
                                    b.id,
                                    { action: "cancel", reason: "Отменено администратором" },
                                    "Запись отменена"
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-white/15 bg-white/5 p-1.5 text-muted hover:text-ink"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </MetallicCard>
      ) : (
        <div className="space-y-5">
          {Object.entries(groupedByDay).map(([day, list]) => (
            <MetallicCard key={day} className="p-5">
              <h2 className="font-display text-2xl capitalize text-gold-light">{day}</h2>
              <div className="mt-4 divide-y divide-gold/10">
                {list.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm text-ink">
                        {new Intl.DateTimeFormat("ru-RU", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Europe/Moscow",
                        }).format(new Date(b.startsAt))}
                      </span>
                      <div>
                        <p className="font-medium text-ink">
                          {b.client.name} · {b.service.name}
                        </p>
                        <p className="text-muted">{b.master.name}</p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 font-mono text-[10px]",
                        STATUS_META[b.status].className
                      )}
                    >
                      {STATUS_META[b.status].label}
                    </span>
                  </div>
                ))}
              </div>
            </MetallicCard>
          ))}
        </div>
      )}

      {/* Create Booking Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-md">
          <MetallicCard className="w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">Новая запись вручную</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer text-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-5 space-y-3.5 text-xs">
              <label className="block">
                <span className="font-mono text-[10px] uppercase text-gold">Процедура</span>
                <select
                  value={newServiceId}
                  onChange={(e) => setNewServiceId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatPrice(s.priceRub)})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-gold">Врач</span>
                  <select
                    value={newMasterId}
                    onChange={(e) => setNewMasterId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                  >
                    {masters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-gold">Дата</span>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                  />
                </label>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-gold">
                  Свободные слоты
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {newSlots.length === 0 ? (
                    <span className="text-muted">Нет доступных окон на дату</span>
                  ) : (
                    newSlots.map((slot) => (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => setNewSlotStart(slot.start)}
                        className={cn(
                          "cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px]",
                          newSlotStart === slot.start
                            ? "border-gold bg-gold text-void"
                            : "border-gold/25 text-ink"
                        )}
                      >
                        {slot.label}
                      </button>
                    ))
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Имя клиента"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  required
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(formatPhone(e.target.value))}
                  placeholder="+7 (999) 000-00-00"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
              </div>
              <textarea
                rows={2}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Комментарий администратора"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              {createError && <p className="text-[#f0b4b4]">{createError}</p>}
              <button
                type="submit"
                disabled={creating}
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void disabled:opacity-50"
              >
                {creating ? "Создание..." : "Создать запись"}
              </button>
            </form>
          </MetallicCard>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-md">
          <MetallicCard className="w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">Перенос записи</h2>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="cursor-pointer text-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted">
              {rescheduleTarget.client.name} · {rescheduleTarget.master.name}
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <input
                type="date"
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <div className="flex flex-wrap gap-1.5">
                {resSlots.map((slot) => (
                  <button
                    key={slot.start}
                    type="button"
                    onClick={() => setResSlotStart(slot.start)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px]",
                      resSlotStart === slot.start
                        ? "border-gold bg-gold text-void"
                        : "border-gold/25 text-ink"
                    )}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
              {resError && <p className="text-[#f0b4b4]">{resError}</p>}
              <button
                type="button"
                disabled={!resSlotStart}
                onClick={() =>
                  void handleAction(
                    rescheduleTarget.id,
                    { action: "reschedule", newStartsAt: resSlotStart },
                    "Запись успешно перенесена"
                  )
                }
                className="w-full cursor-pointer rounded-full bg-gold py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void disabled:opacity-40"
              >
                Сохранить новое время
              </button>
            </div>
          </MetallicCard>
        </div>
      )}
    </div>
  );
}
