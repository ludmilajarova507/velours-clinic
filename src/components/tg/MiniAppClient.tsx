"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { CLINIC_INFO } from "@/lib/mock-data";
import type { PublicMasterCard, PublicService } from "@/lib/public-data";
import type { TimeSlot } from "@/lib/scheduling/slots";
import { buildUpcomingDates, cn, formatDuration, formatPhone, formatPrice } from "@/lib/utils";

interface TgThemeParams {
  bg_color?: string;
  secondary_bg_color?: string;
  text_color?: string;
  hint_color?: string;
  button_color?: string;
  button_text_color?: string;
}

interface TgWebApp {
  initData?: string;
  ready?: () => void;
  expand?: () => void;
  themeParams?: TgThemeParams;
  initDataUnsafe?: {
    user?: { id: number; first_name: string; username?: string };
  };
}

interface MyBooking {
  id: string;
  startsAt: string;
  durationMinutes: number;
  priceRub: number;
  status: string;
  master: { id: string; name: string; shortName: string };
  service: { id: string; name: string };
}

type TabKey = "book" | "visits" | "clinic";

export function MiniAppClient({
  services,
  masters,
}: {
  services: PublicService[];
  masters: PublicMasterCard[];
}) {
  const [tab, setTab] = useState<TabKey>("book");
  const [initData, setInitData] = useState("");
  const [theme, setTheme] = useState<TgThemeParams | null>(null);

  const upcomingDates = useMemo(() => buildUpcomingDates(14), []);
  const [selectedServiceId, setSelectedServiceId] = useState(services[0]?.id ?? "");
  const [selectedMasterId, setSelectedMasterId] = useState(masters[0]?.id ?? "");
  const [selectedDate, setSelectedDate] = useState(upcomingDates[0]?.iso ?? "");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("+7 ");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookedInfo, setBookedInfo] = useState<{
    serviceName: string;
    masterName: string;
    startsAt: string;
  } | null>(null);

  const [myBookings, setMyBookings] = useState<MyBooking[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<MyBooking | null>(null);
  const [resDate, setResDate] = useState(upcomingDates[1]?.iso ?? upcomingDates[0]?.iso ?? "");
  const [resSlots, setResSlots] = useState<TimeSlot[]>([]);
  const [resSlotStart, setResSlotStart] = useState("");

  useEffect(() => {
    const wa = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
    if (wa) {
      wa.ready?.();
      wa.expand?.();
      if (wa.initData) setInitData(wa.initData);
      if (wa.themeParams && Object.keys(wa.themeParams).length > 0) {
        setTheme(wa.themeParams);
      }
      if (wa.initDataUnsafe?.user?.first_name) {
        setClientName(wa.initDataUnsafe.user.first_name);
      }
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "visits") setTab("visits");
  }, []);

  const authHeaders = useMemo(
    (): Record<string, string> =>
      initData ? { "X-Telegram-Init-Data": initData } : {},
    [initData]
  );

  useEffect(() => {
    if (!initData) return;
    fetch("/api/tg/me", { headers: authHeaders, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: {
            client?: { name: string; phone: string } | null;
          } | null
        ) => {
          if (d?.client) {
            setClientName(d.client.name);
            setClientPhone(formatPhone(d.client.phone));
          }
        }
      )
      .catch(() => {});
  }, [initData, authHeaders]);

  const loadVisits = useCallback(async () => {
    if (!initData) return;
    setVisitsLoading(true);
    try {
      const res = await fetch("/api/tg/bookings", {
        headers: authHeaders,
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as { bookings: MyBooking[] };
        setMyBookings(d.bookings);
      }
    } finally {
      setVisitsLoading(false);
    }
  }, [initData, authHeaders]);

  useEffect(() => {
    if (tab === "visits") void loadVisits();
  }, [tab, loadVisits]);

  useEffect(() => {
    if (!selectedMasterId || !selectedServiceId || !selectedDate) return;
    setSlotsLoading(true);
    fetch(
      `/api/availability?masterId=${selectedMasterId}&serviceId=${selectedServiceId}&date=${selectedDate}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d: { slots?: TimeSlot[] }) => {
        setSlots(d.slots ?? []);
        setSelectedSlot(null);
      })
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedMasterId, selectedServiceId, selectedDate]);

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

  const activeService = services.find((s) => s.id === selectedServiceId);
  const filteredMasters = activeService
    ? masters.filter((m) => activeService.masterIds.includes(m.id))
    : masters;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedSlot) {
      setErrorMsg("Выберите свободное время");
      return;
    }
    if (!initData) {
      setErrorMsg("Откройте Mini App внутри Telegram-бота для подтверждения записи.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/tg/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          masterId: selectedMasterId,
          serviceId: selectedServiceId,
          startsAt: selectedSlot.start,
          clientName,
          clientPhone,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        availableSlots?: TimeSlot[];
        booking?: { serviceName: string; masterName: string; startsAt: string };
      };
      if (res.status === 409) {
        setSlots(data.availableSlots ?? []);
        setSelectedSlot(null);
        setErrorMsg(data.error ?? "Этот слот только что заняли. Выберите другое время.");
        return;
      }
      if (!res.ok || !data.booking) {
        setErrorMsg(data.error ?? "Не удалось оформить запись");
        return;
      }
      setBookedInfo(data.booking);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    await fetch(`/api/tg/bookings/${id}/cancel`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ reason: "Отменено клиентом в Mini App" }),
    });
    await loadVisits();
  };

  const handleReschedule = async () => {
    if (!rescheduleTarget || !resSlotStart) return;
    const res = await fetch(`/api/tg/bookings/${rescheduleTarget.id}/reschedule`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ newStartsAt: resSlotStart }),
    });
    if (res.ok) {
      setRescheduleTarget(null);
      await loadVisits();
    }
  };

  const containerStyle = {
    ...(theme?.bg_color ? { backgroundColor: theme.bg_color } : {}),
    ...(theme?.text_color ? { color: theme.text_color } : {}),
  };

  return (
    <div
      className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-void text-ink"
      style={containerStyle}
    >
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-gold/16 bg-[#0b0b10]/92 px-4 py-3.5 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/35 bg-gold/10 font-display text-base text-gold-light">
            V
          </span>
          <div>
            <p className="font-display text-base tracking-[0.14em] text-ink">VELOURS</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-gold">
              Mini App
            </p>
          </div>
        </div>
        <Link
          href="/booking"
          className="rounded-full border border-white/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
        >
          Веб
        </Link>
      </header>

      <main className="flex-1 space-y-4 px-4 pb-24 pt-4">
        {!initData && (
          <div className="flex items-start gap-2.5 rounded-xl border border-gold/25 bg-gold/[0.06] p-3 text-[11px] text-gold-light">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Режим браузерного превью. Для привязки и отправки записи откройте{" "}
              <a
                href={CLINIC_INFO.telegramUrl}
                className="underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                @{CLINIC_INFO.telegramUsername}
              </a>{" "}
              внутри Telegram.
            </span>
          </div>
        )}

        {tab === "book" && (
          <>
            {bookedInfo ? (
              <div className="rounded-2xl border border-ok/35 bg-ok/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-ok" />
                <h1 className="mt-3 font-display text-2xl text-ink">Запись подтверждена</h1>
                <p className="mt-1.5 text-xs text-muted">
                  {bookedInfo.serviceName} · {bookedInfo.masterName}
                </p>
                <p className="mt-1 font-mono text-xs text-gold-light">
                  {new Intl.DateTimeFormat("ru-RU", {
                    day: "numeric",
                    month: "long",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Moscow",
                  }).format(new Date(bookedInfo.startsAt))}
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBookedInfo(null);
                      setTab("visits");
                    }}
                    className="cursor-pointer rounded-full bg-gold px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-void"
                  >
                    Мои записи
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookedInfo(null)}
                    className="cursor-pointer rounded-full border border-gold/30 px-4 py-2 text-xs uppercase tracking-[0.12em] text-gold-light"
                  >
                    Ещё запись
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBook} className="space-y-4">
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                    1. Процедура
                  </p>
                  <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                    {services.map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          setSelectedServiceId(srv.id);
                          if (!srv.masterIds.includes(selectedMasterId)) {
                            setSelectedMasterId(srv.masterIds[0] ?? "");
                          }
                        }}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between rounded-xl border p-3 text-left",
                          srv.id === selectedServiceId
                            ? "border-gold bg-gold/12"
                            : "border-gold/14 bg-surface"
                        )}
                      >
                        <div className="pr-2">
                          <p className="text-xs font-medium text-ink">{srv.name}</p>
                          <p className="font-mono text-[10px] text-muted">
                            {formatDuration(srv.durationMinutes)}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-gold-light">
                          {formatPrice(srv.priceRub)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                    2. Врач
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredMasters.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMasterId(m.id)}
                        className={cn(
                          "cursor-pointer rounded-xl border p-2.5 text-left",
                          m.id === selectedMasterId
                            ? "border-gold bg-gold/12"
                            : "border-gold/14 bg-surface"
                        )}
                      >
                        <p className="text-xs font-medium text-ink">{m.shortName}</p>
                        <p className="font-mono text-[10px] text-muted">
                          ★ {m.rating.toFixed(2)}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                    3. Дата и время
                  </p>
                  <div className="flex gap-1.5 overflow-x-auto pb-2">
                    {upcomingDates.map((d) => (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setSelectedDate(d.iso)}
                        className={cn(
                          "min-w-[54px] shrink-0 cursor-pointer rounded-xl border py-2 text-center font-mono text-[10px]",
                          selectedDate === d.iso
                            ? "border-gold bg-gold text-void font-semibold"
                            : "border-gold/18 bg-surface text-ink"
                        )}
                      >
                        <div>{d.dayShort}</div>
                        <div className="text-sm">{d.dayNum}</div>
                      </button>
                    ))}
                  </div>

                  {slotsLoading ? (
                    <div className="flex items-center gap-2 py-3 text-xs text-muted">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" />
                      Загрузка окон...
                    </div>
                  ) : slots.length === 0 ? (
                    <p className="py-2 text-xs text-muted">Нет свободных окон на эту дату.</p>
                  ) : (
                    <div className="mt-1 grid grid-cols-4 gap-1.5">
                      {slots.map((slot) => (
                        <button
                          key={slot.start}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={cn(
                            "cursor-pointer rounded-full border py-2 font-mono text-xs",
                            selectedSlot?.start === slot.start
                              ? "border-gold bg-gold text-void font-semibold"
                              : "border-gold/22 bg-surface text-ink"
                          )}
                        >
                          {slot.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ваше имя"
                    className="rounded-xl border border-gold/20 bg-surface px-3 py-2.5 text-xs text-ink"
                  />
                  <input
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(formatPhone(e.target.value))}
                    placeholder="+7 (999)..."
                    className="rounded-xl border border-gold/20 bg-surface px-3 py-2.5 font-mono text-xs text-ink"
                  />
                </div>

                {errorMsg && <p className="text-xs text-[#f0b4b4]">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting || !selectedSlot}
                  className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-void disabled:opacity-45"
                >
                  {submitting
                    ? "Записываем..."
                    : selectedSlot
                      ? `Записаться на ${selectedSlot.label}`
                      : "Выберите время"}
                </button>
              </form>
            )}
          </>
        )}

        {tab === "visits" && (
          <div className="space-y-3">
            <h1 className="font-display text-2xl text-ink">Мои записи</h1>
            {!initData ? (
              <p className="text-xs text-muted">
                Откройте Mini App из Telegram-бота, чтобы увидеть свои записи.
              </p>
            ) : visitsLoading ? (
              <p className="text-xs text-muted">Загрузка записей...</p>
            ) : myBookings.length === 0 ? (
              <p className="text-xs text-muted">У вас пока нет записей.</p>
            ) : (
              myBookings.map((b) => {
                const active = b.status === "PENDING" || b.status === "CONFIRMED";
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-gold/18 bg-surface p-4"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-gold-light">{b.status}</span>
                      <span>
                        {new Intl.DateTimeFormat("ru-RU", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Europe/Moscow",
                        }).format(new Date(b.startsAt))}
                      </span>
                    </div>
                    <p className="mt-2 font-display text-xl text-ink">{b.service.name}</p>
                    <p className="text-xs text-muted">
                      {b.master.name} · {formatPrice(b.priceRub)}
                    </p>
                    {active && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRescheduleTarget(b)}
                          className="cursor-pointer rounded-full border border-gold/30 py-2 text-[11px] uppercase text-gold-light"
                        >
                          Перенести
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCancel(b.id)}
                          className="cursor-pointer rounded-full border border-danger/35 py-2 text-[11px] uppercase text-[#f0b4b4]"
                        >
                          Отменить
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "clinic" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-ink">О клинике</h1>
            <div className="space-y-3 rounded-2xl border border-gold/18 bg-surface p-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-ink">
                    {CLINIC_INFO.city}, {CLINIC_INFO.address}
                  </p>
                  <p className="text-xs text-muted">{CLINIC_INFO.metro}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <p className="text-ink">{CLINIC_INFO.hours}</p>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a href={CLINIC_INFO.phoneHref} className="font-mono text-gold-light">
                  {CLINIC_INFO.phone}
                </a>
              </div>
            </div>
          </div>
        )}
      </main>

      {rescheduleTarget && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-void/80 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/25 bg-surface p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-xl text-ink">Перенести запись</p>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="cursor-pointer text-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="date"
              value={resDate}
              onChange={(e) => setResDate(e.target.value)}
              className="mt-3 w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-xs text-ink"
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {resSlots.map((slot) => (
                <button
                  key={slot.start}
                  type="button"
                  onClick={() => setResSlotStart(slot.start)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 font-mono text-xs",
                    resSlotStart === slot.start
                      ? "border-gold bg-gold text-void"
                      : "border-gold/25 text-ink"
                  )}
                >
                  {slot.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={!resSlotStart}
              onClick={() => void handleReschedule()}
              className="mt-4 w-full cursor-pointer rounded-full bg-gold py-2.5 text-xs font-semibold uppercase text-void disabled:opacity-40"
            >
              Подтвердить перенос
            </button>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-md -translate-x-1/2 grid-cols-3 border-t border-gold/16 bg-[#0b0b10]/94 px-2 py-2 backdrop-blur-xl">
        {[
          { key: "book" as const, label: "Записаться", icon: Sparkles },
          { key: "visits" as const, label: "Мои записи", icon: Calendar },
          { key: "clinic" as const, label: "Клиника", icon: UserRound },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "flex cursor-pointer flex-col items-center gap-1 rounded-xl py-2 text-[10px] uppercase tracking-[0.1em]",
              tab === key ? "bg-gold/12 text-gold-light" : "text-muted"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
