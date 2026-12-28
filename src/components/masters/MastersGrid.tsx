"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Star } from "lucide-react";
import type { PublicMasterCard } from "@/lib/public-data";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn } from "@/lib/utils";

interface MastersGridProps {
  masters: PublicMasterCard[];
}

export function MastersGrid({ masters }: MastersGridProps) {
  const [selectedTag, setSelectedTag] = useState<string>("all");

  const tags = useMemo(() => {
    const set = new Set<string>();
    masters.forEach((m) => m.specializations.forEach((s) => set.add(s)));
    return Array.from(set).slice(0, 8);
  }, [masters]);

  const filtered =
    selectedTag === "all"
      ? masters
      : masters.filter((m) => m.specializations.includes(selectedTag));

  return (
    <div className="mt-12">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedTag("all")}
          className={cn(
            "cursor-pointer rounded-full border px-4 py-2 text-xs uppercase tracking-[0.14em] transition-colors",
            selectedTag === "all"
              ? "border-gold bg-gold text-void"
              : "border-gold/20 text-muted hover:border-gold/50 hover:text-ink"
          )}
        >
          Все врачи
        </button>
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setSelectedTag(tag)}
            className={cn(
              "cursor-pointer rounded-full border px-4 py-2 text-xs uppercase tracking-[0.14em] transition-colors",
              selectedTag === tag
                ? "border-gold bg-gold text-void"
                : "border-gold/20 text-muted hover:border-gold/50 hover:text-ink"
            )}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((master) => (
          <MetallicCard key={master.id} className="group flex h-full flex-col overflow-hidden">
            <Link href={`/masters/${master.slug}`} className="block overflow-hidden">
              <div className="relative aspect-[3/4] overflow-hidden bg-elevated">
                <Image
                  src={master.photoUrl}
                  alt={master.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-gold/30 bg-void/78 px-2.5 py-1 font-mono text-[11px] text-gold-light backdrop-blur-md">
                  <Star className="h-3 w-3 fill-gold text-gold" />
                  {master.rating.toFixed(2)}
                </div>
              </div>
            </Link>

            <div className="flex flex-1 flex-col p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                Стаж {master.experienceYears} лет · {master.reviewsCount} отзывов
              </p>
              <Link href={`/masters/${master.slug}`}>
                <h2 className="mt-1.5 font-display text-2xl text-ink transition-colors group-hover:text-gold-light">
                  {master.name}
                </h2>
              </Link>
              <p className="mt-1 text-xs text-muted">{master.grade}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {master.specializations.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] text-ink/75"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-1.5 rounded-lg border border-gold/14 bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-ink/90">
                <Calendar className="h-3.5 w-3.5 text-gold" />
                <span>{master.nextSlotLabel}</span>
              </div>

              <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                <Link
                  href={`/masters/${master.slug}`}
                  className="inline-flex items-center justify-center rounded-full border border-white/14 px-3 py-2 text-[11px] uppercase tracking-[0.12em] text-ink/85 transition-colors hover:border-gold/45 hover:text-gold-light"
                >
                  Подробнее
                </Link>
                <Link
                  href={`/booking?master=${master.slug}`}
                  className="inline-flex items-center justify-center rounded-full border border-gold/35 bg-gold/16 px-3 py-2 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors hover:bg-gold hover:text-void"
                >
                  Записаться
                </Link>
              </div>
            </div>
          </MetallicCard>
        ))}
      </div>
    </div>
  );
}
