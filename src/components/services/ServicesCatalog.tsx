"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Clock, Search, UserRound } from "lucide-react";
import type {
  PublicMasterCard,
  PublicService,
  PublicServiceCategory,
} from "@/lib/public-data";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

interface ServicesCatalogProps {
  categories: PublicServiceCategory[];
  services: PublicService[];
  masters: PublicMasterCard[];
}

export function ServicesCatalog({
  categories,
  services,
  masters,
}: ServicesCatalogProps) {
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (category !== "all" && s.categorySlug !== category) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.fullDescription.toLowerCase().includes(q)
      );
    });
  }, [services, category, query]);

  return (
    <div className="mt-12">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "relative cursor-pointer rounded-full px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors",
              category === "all" ? "text-void" : "text-muted hover:text-ink"
            )}
          >
            {category === "all" && (
              <motion.span
                layoutId="catalog-cat-pill"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6]"
              />
            )}
            <span className="relative z-10">Все направления</span>
          </button>

          {categories.map((cat) => {
            const active = category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setCategory(cat.slug)}
                className={cn(
                  "relative cursor-pointer rounded-full px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors",
                  active ? "text-void" : "text-muted hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="catalog-cat-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6]"
                  />
                )}
                <span className="relative z-10">{cat.name}</span>
              </button>
            );
          })}
        </div>

        <label className="relative w-full max-w-xs">
          <span className="sr-only">Поиск процедуры</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти процедуру..."
            className="w-full rounded-full border border-gold/20 bg-surface py-2.5 pl-11 pr-4 text-sm text-ink placeholder:text-subtle focus:border-gold/55 focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {filtered.map((service) => {
          const doctors = masters.filter((m) =>
            service.masterIds.includes(m.id)
          );

          return (
            <MetallicCard key={service.id} className="flex flex-col p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                      {service.categoryName}
                    </span>
                    {service.tag && (
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-gold-light">
                        {service.tag}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-2xl text-ink sm:text-[1.8rem]">
                    {service.name}
                  </h3>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-base text-gold-light">
                    {service.priceFrom ? "от " : ""}
                    {formatPrice(service.priceRub)}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                    <Clock className="h-3 w-3 text-gold/80" />
                    {formatDuration(service.durationMinutes)}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted">
                {service.fullDescription}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-gold/12 pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <UserRound className="h-3.5 w-3.5 text-gold/75" />
                  {doctors.map((doc) => (
                    <Link
                      key={doc.id}
                      href={`/masters/${doc.slug}`}
                      className="rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1 text-[11px] text-ink/80 transition-colors hover:border-gold/40 hover:text-gold-light"
                    >
                      {doc.shortName}
                    </Link>
                  ))}
                </div>

                <Link
                  href={`/booking?service=${service.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/14 px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-gold-light transition-colors hover:bg-gold hover:text-void"
                >
                  Записаться
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </MetallicCard>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="mt-10 rounded-2xl border border-gold/14 bg-surface p-10 text-center">
          <p className="font-display text-2xl text-ink">Ничего не найдено</p>
          <p className="mt-2 text-sm text-muted">
            Попробуйте изменить запрос или сбросить фильтр направления.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="mt-5 cursor-pointer rounded-full border border-gold/35 px-5 py-2 text-xs uppercase tracking-[0.16em] text-gold-light hover:bg-gold/10"
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </div>
  );
}
