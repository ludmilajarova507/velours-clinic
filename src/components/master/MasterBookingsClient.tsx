"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2, UserRound, UserX } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

interface MasterBookingRow {
  id: string;
  startsAt: string;
  durationMinutes: number;
  priceRub: number;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  comment: string | null;
  service: { id: string; name: string };
  client: { id: string; name: string; phone: string };
}

const STATUS_BADGE: Record<MasterBookingRow["status"], { label: string; cls: string }> = {
  PENDING: { label: "Ожидает", cls: "border-warn/40 bg-warn/12 text-[#f2d6a8]" },
  CONFIRMED: { label: "Подтверждена", cls: "border-gold/40 bg-gold/12 text-gold-light" },
  COMPLETED: { label: "Завершена", cls: "border-ok/40 bg-ok/12 text-ok" },
  CANCELLED: { label: "Отменена", cls: "border-white/15 bg-white/5 text-muted" },
  NO_SHOW: { label: "Неявка", cls: "border-danger/40 bg-danger/12 text-[#f0b4b4]" },
};

export function MasterBookingsClient() {
  const [scope, setScope] = useState<"today" | "week" | "all">("all");
  const [bookings, setBookings] = useState<MasterBookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/master/bookings?scope=${scope}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as { bookings: MasterBookingRow[] };
        setBookings(d.bookings);
      }
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const setStatus = async (id: string, status: "COMPLETED" | "NO_SHOW") => {
    await fetch(`/api/master/bookings/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadBookings();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Личный приём
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Мои записи</h1>
        </div>
        <div className="flex gap-2">
          {[
            { k: "today" as const, l: "Сегодня" },
            { k: "week" as const, l: "Неделя" },
            { k: "all" as const, l: "Все" },
          ].map(({ k, l }) => (
            <button
              key={k}
              type="button"
              onClick={() => setScope(k)}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.12em]",
                scope === k
                  ? "border-gold bg-gold text-void font-semibold"
                  : "border-gold/20 text-muted hover:text-ink"
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-gold" />
          Загрузка расписания...
        </div>
      ) : bookings.length === 0 ? (
        <MetallicCard className="p-10 text-center text-sm text-muted">
          В выбранном периоде записей пока нет.
        </MetallicCard>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const active = b.status === "PENDING" || b.status === "CONFIRMED";
            const badge = STATUS_BADGE[b.status];
            return (
              <MetallicCard key={b.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm text-gold-light">
                        {new Intl.DateTimeFormat("ru-RU", {
                          day: "2-digit",
                          month: "long",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Europe/Moscow",
                        }).format(new Date(b.startsAt))}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 font-mono text-[10px]",
                          badge.cls
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl text-ink">
                      {b.service.name}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      {b.client.name} · +{b.client.phone} ·{" "}
                      {formatDuration(b.durationMinutes)} · {formatPrice(b.priceRub)}
                    </p>
                    {b.comment && (
                      <p className="mt-2 text-xs italic text-ink/75">«{b.comment}»</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/master/clients/${b.client.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] text-ink/85 hover:border-gold/45 hover:text-gold-light"
                    >
                      <UserRound className="h-3.5 w-3.5" />
                      Клиент
                    </Link>
                    {active && (
                      <>
                        <button
                          type="button"
                          onClick={() => void setStatus(b.id, "COMPLETED")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ok/40 bg-ok/12 px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] text-ok hover:bg-ok/20"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Завершить
                        </button>
                        <button
                          type="button"
                          onClick={() => void setStatus(b.id, "NO_SHOW")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-danger/40 bg-danger/12 px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] text-[#f0b4b4] hover:bg-danger/20"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Неявка
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </MetallicCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
