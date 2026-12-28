"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, Plus, Trash2 } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { formatDuration, formatPrice } from "@/lib/utils";

interface ClientData {
  client: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    telegramUsername: string | null;
  };
  bookings: Array<{
    id: string;
    startsAt: string;
    durationMinutes: number;
    priceRub: number;
    status: string;
    serviceName: string;
    comment: string | null;
  }>;
  notes: Array<{
    id: string;
    content: string;
    createdAt: string;
  }>;
}

export function MasterClientDetail({ clientId }: { clientId: string }) {
  const [data, setData] = useState<ClientData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newNote, setNewNote] = useState("");

  const loadClient = useCallback(async () => {
    const res = await fetch(`/api/master/clients/${clientId}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      setError("Клиент не найден среди ваших записей");
      return;
    }
    setData((await res.json()) as ClientData);
  }, [clientId]);

  useEffect(() => {
    void loadClient();
  }, [loadClient]);

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    const res = await fetch("/api/master/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, content: newNote }),
    });
    if (res.ok) {
      setNewNote("");
      await loadClient();
    }
  };

  const deleteNote = async (id: string) => {
    await fetch(`/api/master/notes?id=${id}`, { method: "DELETE" });
    await loadClient();
  };

  if (error) {
    return (
      <div className="space-y-4">
        <Link href="/master" className="inline-flex items-center gap-2 text-xs text-gold-light">
          <ArrowLeft className="h-3.5 w-3.5" /> Назад
        </Link>
        <p className="text-sm text-[#f0b4b4]">{error}</p>
      </div>
    );
  }

  if (!data) return <p className="text-sm text-muted">Загрузка карточки клиента...</p>;

  return (
    <div className="space-y-6">
      <Link
        href="/master"
        className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted hover:text-gold-light"
      >
        <ArrowLeft className="h-3.5 w-3.5" />К моим записям
      </Link>

      <MetallicCard className="p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
          Карточка пациента
        </p>
        <h1 className="mt-1 font-display text-4xl text-ink">{data.client.name}</h1>
        <p className="mt-1 font-mono text-xs text-muted">
          +{data.client.phone}
          {data.client.email ? ` · ${data.client.email}` : ""}
          {data.client.telegramUsername ? ` · @${data.client.telegramUsername}` : ""}
        </p>
      </MetallicCard>

      <div className="grid gap-6 lg:grid-cols-12">
        <MetallicCard className="p-6 lg:col-span-6">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
            <FileText className="h-4 w-4" />
            <span>Приватные клинические заметки</span>
          </div>
          <p className="mt-1.5 text-xs text-subtle">
            Тип кожи, аллергии, использованные препараты и протоколы. Видны только вам и
            администратору.
          </p>

          <form onSubmit={addNote} className="mt-4 space-y-2.5">
            <textarea
              rows={3}
              required
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Добавить клиническую заметку..."
              className="w-full rounded-xl border border-gold/20 bg-void p-3 text-xs text-ink focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-void"
            >
              <Plus className="h-3.5 w-3.5" />
              Сохранить заметку
            </button>
          </form>

          <div className="mt-5 space-y-2.5">
            {data.notes.length === 0 ? (
              <p className="text-xs text-muted">Заметок пока нет.</p>
            ) : (
              data.notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-gold/12 bg-white/[0.02] p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="leading-relaxed text-ink/90">{n.content}</p>
                    <button
                      type="button"
                      onClick={() => void deleteNote(n.id)}
                      className="cursor-pointer text-muted hover:text-[#f0b4b4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-subtle">
                    {new Intl.DateTimeFormat("ru-RU", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(n.createdAt))}
                  </p>
                </div>
              ))
            )}
          </div>
        </MetallicCard>

        <MetallicCard className="p-6 lg:col-span-6">
          <h2 className="font-display text-2xl text-ink">История визитов к вам</h2>
          <div className="mt-4 divide-y divide-gold/10">
            {data.bookings.map((b) => (
              <div key={b.id} className="py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink">{b.serviceName}</span>
                  <span className="font-mono text-gold-light">{b.status}</span>
                </div>
                <p className="mt-1 font-mono text-[10px] text-muted">
                  {new Intl.DateTimeFormat("ru-RU", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Moscow",
                  }).format(new Date(b.startsAt))}{" "}
                  · {formatDuration(b.durationMinutes)} · {formatPrice(b.priceRub)}
                </p>
              </div>
            ))}
          </div>
        </MetallicCard>
      </div>
    </div>
  );
}
