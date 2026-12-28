"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { PublicService, PublicServiceCategory } from "@/lib/public-data";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

interface ServicesShowcaseProps {
  categories: PublicServiceCategory[];
  services: PublicService[];
}

export function ServicesShowcase({ categories, services }: ServicesShowcaseProps) {
  const [activeTab, setActiveTab] = useState<string>("popular");

  const tabs = [
    { value: "popular", label: "Популярные" },
    ...categories.map((c) => ({ value: c.slug, label: c.name })),
  ];

  const filtered =
    activeTab === "popular"
      ? services.filter((s) => s.isPopular)
      : services.filter((s) => s.categorySlug === activeTab);

  return (
    <section className="relative border-t border-white/[0.06] bg-void py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-normal leading-[1.02] text-ink sm:text-6xl">
              Протоколы и стоимость
            </h2>
            <p className="mt-4 text-base text-muted">
              Все процедуры выполняются сертифицированными в РФ препаратами с проверкой
              маркировки при пациенте.
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 border-b border-gold/40 pb-1 text-sm text-gold-light transition-colors hover:border-ink hover:text-ink"
          >
            <span>Открыть весь каталог</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 flex flex-wrap gap-6 border-b border-white/[0.1] pb-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "relative cursor-pointer pb-2 text-sm transition-colors",
                  active ? "text-gold-light" : "text-muted hover:text-ink"
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="services-tab-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 -bottom-[17px] h-px bg-gold-light"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="divide-y divide-white/[0.08] border-b border-white/[0.08]"
              >
                {filtered.map((service) => (
                  <Link
                    key={service.id}
                    href={`/booking?service=${service.slug}`}
                    data-cursor="Запись"
                    className="group flex flex-col justify-between gap-4 py-6 transition-colors sm:flex-row sm:items-center"
                  >
                    <div className="max-w-xl">
                      <h3 className="font-display text-2xl text-ink transition-colors group-hover:text-gold-light sm:text-[1.9rem]">
                        {service.name}
                      </h3>
                      <p className="mt-1 text-sm text-muted">{service.shortDescription}</p>
                    </div>
                    <div className="flex shrink-0 items-baseline gap-6 sm:text-right">
                      <span className="text-xs text-subtle">
                        {formatDuration(service.durationMinutes)}
                      </span>
                      <span className="font-mono text-base text-ink group-hover:text-gold-light">
                        {service.priceFrom ? "от " : ""}
                        {formatPrice(service.priceRub)}
                      </span>
                    </div>
                  </Link>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:sticky lg:top-28 lg:col-span-4">
            <div className="overflow-hidden rounded-[2px] border border-white/[0.08] bg-surface">
              <div className="relative aspect-[4/3]">
                <Image
                  src="/images/clinic-ritual.jpg"
                  alt="Клеточные препараты и сыворотки VELOURS Clinic"
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl text-ink">
                  Начните с 3D-диагностики VISIA
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Аппаратное сканирование кожи в 8 спектрах и годовая стратегия ухода от
                  врача-дерматолога.
                </p>
                <Link
                  href="/booking?service=visia-3d-consultation"
                  className="mt-5 inline-flex items-center gap-2 border-b border-gold-light pb-1 text-sm text-gold-light hover:text-ink"
                >
                  <span>Записаться на консультацию</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
