"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, MapPin, Phone, Sparkles, UserRound } from "lucide-react";
import { CLINIC_INFO, MASTERS, SERVICES } from "@/lib/mock-data";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

interface TgThemeParams {
  bg_color?: string;
  secondary_bg_color?: string;
  text_color?: string;
  hint_color?: string;
  button_color?: string;
  button_text_color?: string;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready?: () => void;
        expand?: () => void;
        themeParams?: TgThemeParams;
      };
    };
  }
}

type TabKey = "book" | "visits" | "clinic";

export default function TelegramMiniAppPreview() {
  const [tab, setTab] = useState<TabKey>("book");
  const [theme, setTheme] = useState<TgThemeParams | null>(null);
  const [selectedServiceSlug, setSelectedServiceSlug] = useState(SERVICES[0].slug);
  const [selectedMasterSlug, setSelectedMasterSlug] = useState(MASTERS[0].slug);
  const [selectedSlot, setSelectedSlot] = useState("16:30");
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    const wa = window.Telegram?.WebApp;
    wa?.ready?.();
    wa?.expand?.();
    if (wa?.themeParams && Object.keys(wa.themeParams).length > 0) {
      setTheme(wa.themeParams);
    }
  }, []);

  const bgStyle = theme?.bg_color ? { backgroundColor: theme.bg_color } : undefined;
  const textStyle = theme?.text_color ? { color: theme.text_color } : undefined;

  const activeService = SERVICES.find((s) => s.slug === selectedServiceSlug) ?? SERVICES[0];
  const activeMaster = MASTERS.find((m) => m.slug === selectedMasterSlug) ?? MASTERS[0];

  return (
    <div
      className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-void text-ink"
      style={{ ...bgStyle, ...textStyle }}
    >
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-gold/16 bg-[#0b0b10]/90 px-4 py-3.5 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/35 bg-gold/10 font-display text-base text-gold-light">
            V
          </span>
          <div>
            <p className="font-display text-base tracking-[0.14em] text-ink">VELOURS</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-gold">
              Telegram Mini App
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="rounded-full border border-white/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink"
        >
          Сайт
        </Link>
      </header>

      <main className="flex-1 space-y-5 px-4 pb-24 pt-5">
        {tab === "book" && (
          <>
            <div className="rounded-2xl border border-gold/20 bg-surface p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                Быстрая запись
              </p>
              <h1 className="mt-1 font-display text-2xl text-ink">
                Выберите процедуру и окно
              </h1>
              <p className="mt-1 text-xs text-muted">
                Превью-интерфейс Mini App. Подключение к единому API и Telegram initData — на
                Шаге 6.
              </p>
            </div>

            {booked ? (
              <div className="rounded-2xl border border-ok/35 bg-ok/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-ok" />
                <p className="mt-3 font-display text-2xl text-ink">Заявка создана</p>
                <p className="mt-1 text-xs text-muted">
                  {activeService.name} · {activeMaster.shortName} · Сегодня, {selectedSlot}
                </p>
                <button
                  type="button"
                  onClick={() => setBooked(false)}
                  className="mt-4 cursor-pointer rounded-full border border-gold/35 px-4 py-2 text-xs uppercase tracking-[0.14em] text-gold-light"
                >
                  Изменить
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                    1. Процедура
                  </p>
                  <div className="space-y-2">
                    {SERVICES.slice(0, 4).map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => setSelectedServiceSlug(srv.slug)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition-colors",
                          srv.slug === selectedServiceSlug
                            ? "border-gold bg-gold/12"
                            : "border-gold/14 bg-surface"
                        )}
                      >
                        <div className="pr-3">
                          <p className="text-sm font-medium text-ink">{srv.name}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted">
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
                    {MASTERS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMasterSlug(m.slug)}
                        className={cn(
                          "cursor-pointer rounded-xl border p-3 text-left transition-colors",
                          m.slug === selectedMasterSlug
                            ? "border-gold bg-gold/12"
                            : "border-gold/14 bg-surface"
                        )}
                      >
                        <p className="text-sm font-medium text-ink">{m.shortName}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-muted">
                          ★ {m.rating.toFixed(2)} · {m.experienceYears} л.
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                    3. Слоты на сегодня
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {["14:00", "16:30", "18:00", "19:30"].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={cn(
                          "cursor-pointer rounded-full border py-2.5 font-mono text-xs",
                          selectedSlot === slot
                            ? "border-gold bg-gold text-void font-semibold"
                            : "border-gold/22 bg-surface text-ink"
                        )}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setBooked(true)}
                  className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-void"
                >
                  Записаться на {selectedSlot}
                </button>
              </div>
            )}
          </>
        )}

        {tab === "visits" && (
          <div className="space-y-3">
            <h1 className="font-display text-2xl text-ink">Мои записи</h1>
            <div className="rounded-2xl border border-gold/18 bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-ok/40 bg-ok/12 px-2.5 py-0.5 font-mono text-[10px] text-ok">
                  Подтверждена
                </span>
                <span className="font-mono text-[11px] text-gold-light">Завтра, 15:00</span>
              </div>
              <p className="mt-3 font-display text-xl text-ink">Биоремоделирование Profhilo</p>
              <p className="mt-1 text-xs text-muted">Елена Воронцова · 40 мин</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="rounded-full border border-gold/28 py-2 text-[11px] uppercase tracking-[0.12em] text-gold-light"
                >
                  Перенести
                </button>
                <button
                  type="button"
                  className="rounded-full border border-danger/35 py-2 text-[11px] uppercase tracking-[0.12em] text-danger"
                >
                  Отменить
                </button>
              </div>
            </div>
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

      <nav className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-md -translate-x-1/2 grid-cols-3 border-t border-gold/16 bg-[#0b0b10]/94 px-2 py-2 backdrop-blur-xl">
        {[
          { key: "book" as const, label: "Записаться", icon: Sparkles },
          { key: "visits" as const, label: "Мои записи", icon: Calendar },
          { key: "clinic" as const, label: "Клиника", icon: UserRound },
        ].map(({ key, label, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1 rounded-xl py-2 text-[10px] uppercase tracking-[0.1em] transition-colors",
                active ? "bg-gold/12 text-gold-light" : "text-muted"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
