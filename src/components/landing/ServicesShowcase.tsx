"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Clock } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SERVICE_CATEGORIES, SERVICES, type ServiceCategorySlug } from "@/lib/mock-data";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

type TabValue = "popular" | ServiceCategorySlug;

const TABS: Array<{ value: TabValue; label: string }> = [
  { value: "popular", label: "Популярные" },
  ...SERVICE_CATEGORIES.map((c) => ({ value: c.slug, label: c.name })),
];

export function ServicesShowcase() {
  const [activeTab, setActiveTab] = useState<TabValue>("popular");

  const filtered =
    activeTab === "popular"
      ? SERVICES.filter((s) => s.isPopular)
      : SERVICES.filter((s) => s.categorySlug === activeTab);

  return (
    <section className="relative border-t border-gold/10 bg-void py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeader
            index="02 / ПРОТОКОЛЫ"
            title={
              <>
                Ключевые <span className="italic text-gold-light">процедуры</span>
              </>
            }
            description="Выберите направление, чтобы посмотреть длительность и стоимость, или перейдите к полному каталогу с фильтром по врачам."
          />
          <MagneticButton href="/services" variant="outline">
            Все процедуры
            <ArrowUpRight className="h-4 w-4" />
          </MagneticButton>
        </div>

        {/* Category Tabs with shared layoutId indicator */}
        <div className="mt-12 flex flex-wrap gap-2 border-b border-gold/12 pb-4">
          {TABS.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "relative cursor-pointer rounded-full px-4 py-2 text-xs uppercase tracking-[0.16em] transition-colors",
                  active ? "text-[#070709]" : "text-muted hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="services-showcase-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="divide-y divide-gold/12 border-b border-gold/12"
              >
                {filtered.map((service) => (
                  <div
                    key={service.id}
                    className="group flex flex-col justify-between gap-4 py-6 transition-colors sm:flex-row sm:items-center"
                  >
                    <div className="max-w-xl">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-2xl text-ink transition-colors group-hover:text-gold-light sm:text-[1.75rem]">
                          {service.name}
                        </h3>
                        {service.tag && (
                          <span className="rounded-full border border-gold/30 bg-gold/8 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-gold-light">
                            {service.tag}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-muted">{service.shortDescription}</p>
                    </div>

                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-base text-ink">
                          {service.priceFrom ? "от " : ""}
                          {formatPrice(service.priceRub)}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                          <Clock className="h-3 w-3 text-gold/80" />
                          {formatDuration(service.durationMinutes)}
                        </p>
                      </div>

                      <Link
                        href={`/booking?service=${service.slug}`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/30 text-gold-light transition-all duration-300 hover:border-gold hover:bg-gold hover:text-void"
                        aria-label={`Записаться на ${service.name}`}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:sticky lg:top-28 lg:col-span-4">
            <div className="overflow-hidden rounded-2xl border border-gold/18 bg-surface">
              <div className="relative aspect-[4/3]">
                <Image
                  src="/images/treatment-editorial.svg"
                  alt="Сертифицированные препараты VELOURS"
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                  Не знаете, с чего начать?
                </p>
                <p className="mt-2 font-display text-2xl text-ink">
                  3D-диагностика VISIA + план врача
                </p>
                <p className="mt-2 text-sm text-muted">
                  Анализ состояния кожи в 8 спектрах и прозрачная стратегия преображения на
                  год вперёд.
                </p>
                <MagneticButton
                  href="/booking?service=visia-3d-consultation"
                  size="sm"
                  className="mt-5 w-full"
                >
                  Записаться на диагностику
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
