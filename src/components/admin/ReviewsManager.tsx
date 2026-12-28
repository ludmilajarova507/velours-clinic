"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, MessageSquare, Star } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn } from "@/lib/utils";

interface ReviewRow {
  id: string;
  authorName: string;
  serviceName: string | null;
  rating: number;
  comment: string;
  adminReply: string | null;
  isPublished: boolean;
  createdAt: string;
  master: { id: string; name: string };
}

export function ReviewsManager() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [filter, setFilter] = useState<"all" | "published" | "hidden">("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    const res = await fetch(`/api/admin/reviews?filter=${filter}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = (await res.json()) as { reviews: ReviewRow[] };
      setReviews(d.reviews);
      const nextDrafts: Record<string, string> = {};
      d.reviews.forEach((r) => {
        nextDrafts[r.id] = r.adminReply ?? "";
      });
      setReplyDrafts(nextDrafts);
    }
  }, [filter]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const togglePublish = async (r: ReviewRow) => {
    await fetch(`/api/admin/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !r.isPublished }),
    });
    await loadReviews();
  };

  const saveReply = async (id: string) => {
    await fetch(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminReply: replyDrafts[id] ?? "" }),
    });
    setSavedId(id);
    setTimeout(() => setSavedId(null), 1800);
    await loadReviews();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Репутация
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Модерация отзывов</h1>
        </div>
        <div className="flex gap-2">
          {[
            { k: "all" as const, l: "Все" },
            { k: "published" as const, l: "Опубликованы" },
            { k: "hidden" as const, l: "Скрыты" },
          ].map(({ k, l }) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-1.5 text-xs",
                filter === k
                  ? "border-gold bg-gold text-void"
                  : "border-gold/20 text-muted"
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {reviews.map((r) => (
          <MetallicCard key={r.id} className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
                    ))}
                  </div>
                  <span className="text-sm font-medium text-ink">{r.authorName}</span>
                  <span className="text-xs text-muted">→ {r.master.name}</span>
                </div>
                {r.serviceName && (
                  <p className="mt-1 font-mono text-[10px] text-gold">{r.serviceName}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => void togglePublish(r)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px]",
                  r.isPublished
                    ? "border-ok/40 bg-ok/12 text-ok"
                    : "border-white/15 bg-white/5 text-muted"
                )}
              >
                {r.isPublished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {r.isPublished ? "Опубликован" : "Скрыт"}
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink/90">«{r.comment}»</p>

            <div className="mt-4 flex flex-col gap-2 border-t border-gold/12 pt-4 sm:flex-row">
              <div className="relative flex-1">
                <MessageSquare className="pointer-events-none absolute left-3 top-3 h-3.5 w-3.5 text-gold/60" />
                <input
                  value={replyDrafts[r.id] ?? ""}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                  }
                  placeholder="Ответ администратора клиники..."
                  className="w-full rounded-lg border border-gold/20 bg-void py-2 pl-9 pr-3 text-xs text-ink focus:border-gold focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void saveReply(r.id)}
                className="cursor-pointer rounded-full border border-gold/35 bg-gold/14 px-5 py-2 text-xs uppercase tracking-[0.14em] text-gold-light hover:bg-gold hover:text-void"
              >
                {savedId === r.id ? "Сохранено ✓" : "Сохранить ответ"}
              </button>
            </div>
          </MetallicCard>
        ))}
      </div>
    </div>
  );
}
