"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  GraduationCap,
  Star,
  X,
} from "lucide-react";
import type { PublicMasterDetail } from "@/lib/public-data";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

interface MasterProfileClientProps {
  master: PublicMasterDetail;
}

function formatDayTab(dateStr: string, index: number): { short: string; label: string } {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayShort =
    index === 0
      ? "сег"
      : new Intl.DateTimeFormat("ru-RU", { weekday: "short", timeZone: "UTC" })
          .format(dt)
          .replace(".", "");
  const monthShort = new Intl.DateTimeFormat("ru-RU", {
    month: "short",
    timeZone: "UTC",
  })
    .format(dt)
    .replace(".", "");
  return { short: dayShort, label: `${String(d).padStart(2, "0")} ${monthShort}` };
}

export function MasterProfileClient({ master }: MasterProfileClientProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(
    master.upcomingDays[0]?.date ?? ""
  );

  const portfolioCount = master.portfolio.length;
  const activeDay =
    master.upcomingDays.find((d) => d.date === selectedDate) ??
    master.upcomingDays[0];

  useEffect(() => {
    if (lightboxIndex === null || portfolioCount === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % portfolioCount
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + portfolioCount) % portfolioCount
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, portfolioCount]);

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32 lg:px-10">
      <Link
        href="/masters"
        className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-gold-light"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Все специалисты
      </Link>

      {/* Hero */}
      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-gold/20 bg-surface">
            <Image
              src={master.photoUrl}
              alt={master.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-void/65 via-transparent to-transparent" />
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
            {master.grade}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[0.98] text-ink sm:text-6xl">
            {master.name}
          </h1>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-surface px-4 py-2 font-mono text-xs text-ink">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" />
              {master.rating.toFixed(2)} ({master.reviewsCount} отзывов)
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-surface px-4 py-2 font-mono text-xs text-ink">
              Стаж {master.experienceYears} лет
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/20 bg-gold/8 px-4 py-2 font-mono text-xs text-gold-light">
              <Calendar className="h-3.5 w-3.5" />
              {master.nextSlotLabel}
            </div>
          </div>

          <p className="mt-7 max-w-2xl text-base leading-relaxed text-muted">{master.bio}</p>

          <blockquote className="mt-6 border-l border-gold/45 pl-5 font-display text-2xl italic text-gold-light">
            «{master.approach}»
          </blockquote>

          <div className="mt-7 flex flex-wrap gap-2">
            {master.specializations.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-gold/22 bg-white/[0.02] px-3.5 py-1.5 text-xs text-ink/85"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-9 flex flex-wrap gap-4">
            <MagneticButton href={`/booking?master=${master.slug}`} size="lg">
              Записаться к врачу
              <ArrowUpRight className="h-4 w-4" />
            </MagneticButton>
            <MagneticButton href="#slots" variant="outline" size="lg">
              Ближайшие слоты
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* Education */}
      {master.education.length > 0 && (
        <MetallicCard className="mt-16 p-7 sm:p-9">
          <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.22em] text-gold">
            <GraduationCap className="h-4 w-4" />
            <span>Образование и сертификация</span>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {master.education.map((item, idx) => (
              <div
                key={item}
                className="rounded-xl border border-gold/12 bg-white/[0.02] p-5 text-sm text-ink/90"
              >
                <span className="font-mono text-[10px] text-gold/75">0{idx + 1}</span>
                <p className="mt-2 leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </MetallicCard>
      )}

      {/* Portfolio Slider + Lightbox */}
      {portfolioCount > 0 && (
        <section className="mt-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
                ПОРТФОЛИО
              </p>
              <h2 className="mt-2 font-display text-4xl text-ink">
                Кейсы и <span className="italic text-gold-light">результаты</span>
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted">
                0{slideIndex + 1} / 0{portfolioCount}
              </span>
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((prev) => (prev - 1 + portfolioCount) % portfolioCount)
                }
                aria-label="Предыдущий кейс"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gold/25 bg-surface text-ink hover:border-gold hover:text-gold-light"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIndex((prev) => (prev + 1) % portfolioCount)}
                aria-label="Следующий кейс"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gold/25 bg-surface text-ink hover:border-gold hover:text-gold-light"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-gold/18 bg-surface">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={master.portfolio[slideIndex].id}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={master.portfolio[slideIndex].imageUrl}
                      alt={master.portfolio[slideIndex].title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      className="object-cover object-top"
                    />
                  </motion.div>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setLightboxIndex(slideIndex)}
                  className="absolute right-4 top-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold/35 bg-void/75 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-gold-light backdrop-blur-md transition-colors hover:bg-gold hover:text-void"
                >
                  <Expand className="h-3.5 w-3.5" />
                  Lightbox
                </button>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void/90 via-void/45 to-transparent p-6">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light">
                    {master.portfolio[slideIndex].serviceTag}
                    {master.portfolio[slideIndex].sessions
                      ? ` · ${master.portfolio[slideIndex].sessions}`
                      : ""}
                  </span>
                  <h3 className="mt-1 font-display text-2xl text-ink sm:text-3xl">
                    {master.portfolio[slideIndex].title}
                  </h3>
                  {master.portfolio[slideIndex].caption && (
                    <p className="mt-1 text-sm text-muted">
                      {master.portfolio[slideIndex].caption}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-row gap-3 overflow-x-auto lg:col-span-4 lg:flex-col">
              {master.portfolio.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  className={cn(
                    "flex min-w-[220px] cursor-pointer items-center gap-4 rounded-xl border p-3 text-left transition-all lg:min-w-0",
                    idx === slideIndex
                      ? "border-gold/55 bg-gold/10"
                      : "border-white/10 bg-surface hover:border-gold/25"
                  )}
                >
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-elevated">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    {item.serviceTag && (
                      <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-gold">
                        {item.serviceTag}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Nearest real DB slots */}
      <section id="slots" className="mt-20 scroll-mt-28">
        <MetallicCard className="p-7 sm:p-9">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
                РАСПИСАНИЕ
              </p>
              <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                Ближайшие свободные слоты
              </h2>
            </div>
            <p className="text-xs text-muted">
              Реальное расписание из БД с учётом перерывов, выходных и записей
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {master.upcomingDays.map((day, idx) => {
              const info = formatDayTab(day.date, idx);
              const active = day.date === activeDay?.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDate(day.date)}
                  className={cn(
                    "flex cursor-pointer flex-col items-center rounded-xl border px-4 py-2.5 font-mono transition-colors",
                    active
                      ? "border-gold bg-gold text-void"
                      : "border-gold/18 bg-white/[0.02] text-ink hover:border-gold/45"
                  )}
                >
                  <span className="text-[10px] uppercase">{info.short}</span>
                  <span className="text-base font-medium">{info.label}</span>
                  <span className="text-[10px] opacity-70">
                    {day.slots.length > 0 ? `${day.slots.length} окон` : "нет"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {activeDay && activeDay.slots.length > 0 ? (
              activeDay.slots.map((slot) => (
                <Link
                  key={slot.start}
                  href={`/booking?master=${master.slug}&date=${activeDay.date}&time=${slot.label}`}
                  className="rounded-full border border-gold/28 bg-surface px-5 py-2.5 font-mono text-sm text-ink transition-all hover:border-gold hover:bg-gold hover:text-void"
                >
                  {slot.label}
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted">
                На выбранный день свободных окон нет — выходной или всё время занято.
              </p>
            )}
          </div>
        </MetallicCard>
      </section>

      {/* Services of this master */}
      <section className="mt-20">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
          УСЛУГИ ВРАЧА
        </p>
        <h2 className="mt-2 font-display text-4xl text-ink">
          Процедуры и <span className="italic text-gold-light">стоимость</span>
        </h2>

        <div className="mt-8 divide-y divide-gold/12 border-y border-gold/12">
          {master.services.map((service) => (
            <div
              key={service.id}
              className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
            >
              <div>
                <h3 className="font-display text-2xl text-ink">{service.name}</h3>
                <p className="mt-1 text-sm text-muted">{service.shortDescription}</p>
              </div>
              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="font-mono text-base text-gold-light">
                    {service.priceFrom ? "от " : ""}
                    {formatPrice(service.priceRub)}
                  </p>
                  <p className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                    <Clock className="h-3 w-3 text-gold/80" />
                    {formatDuration(service.durationMinutes)}
                  </p>
                </div>
                <Link
                  href={`/booking?master=${master.slug}&service=${service.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/14 px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-gold-light transition-colors hover:bg-gold hover:text-void"
                >
                  Записаться
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {master.reviews.length > 0 && (
        <section className="mt-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">ОТЗЫВЫ</p>
          <h2 className="mt-2 font-display text-4xl text-ink">Что говорят о враче</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {master.reviews.map((review) => (
              <MetallicCard key={review.id} className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-muted">{review.dateLabel}</span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink/90">«{review.comment}»</p>
                <div className="mt-5 flex items-center justify-between border-t border-gold/10 pt-3 text-xs">
                  <span className="font-medium text-gold-light">{review.authorName}</span>
                  <span className="text-muted">{review.serviceName ?? ""}</span>
                </div>
              </MetallicCard>
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-void/94 p-4 backdrop-blur-2xl sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Закрыть просмотр"
              className="absolute right-5 top-5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-gold/30 bg-surface text-ink hover:border-gold hover:text-gold-light"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === null ? null : (prev - 1 + portfolioCount) % portfolioCount
                );
              }}
              aria-label="Предыдущее фото"
              className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gold/30 bg-surface/90 text-ink hover:border-gold"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === null ? null : (prev + 1) % portfolioCount
                );
              }}
              aria-label="Следующее фото"
              className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gold/30 bg-surface/90 text-ink hover:border-gold"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl overflow-hidden rounded-2xl border border-gold/25 bg-surface"
            >
              <div className="relative aspect-[4/3] w-full bg-void">
                <Image
                  src={master.portfolio[lightboxIndex].imageUrl}
                  alt={master.portfolio[lightboxIndex].title}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-gold/15 p-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                    {master.portfolio[lightboxIndex].serviceTag}
                    {master.portfolio[lightboxIndex].sessions
                      ? ` · ${master.portfolio[lightboxIndex].sessions}`
                      : ""}
                  </p>
                  <p className="mt-1 font-display text-2xl text-ink">
                    {master.portfolio[lightboxIndex].title}
                  </p>
                  {master.portfolio[lightboxIndex].caption && (
                    <p className="mt-1 text-sm text-muted">
                      {master.portfolio[lightboxIndex].caption}
                    </p>
                  )}
                </div>
                <span className="font-mono text-xs text-muted">
                  0{lightboxIndex + 1} / 0{portfolioCount}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
