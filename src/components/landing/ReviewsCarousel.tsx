"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MetallicCard } from "@/components/ui/MetallicCard";
import type { PublicReview } from "@/lib/public-data";

interface ReviewsCarouselProps {
  reviews: PublicReview[];
}

export function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  const [index, setIndex] = useState(0);

  if (reviews.length === 0) return null;

  const safeIndex = index % reviews.length;
  const current = reviews[safeIndex];

  const handlePrev = () =>
    setIndex((prev) => (prev - 1 + reviews.length) % reviews.length);
  const handleNext = () => setIndex((prev) => (prev + 1) % reviews.length);

  return (
    <section className="relative overflow-hidden border-t border-gold/10 bg-void py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-1/2 h-[460px] w-[460px] -translate-y-1/2 rounded-full bg-gold/5 blur-[120px]"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeader
            index="04 / ОТЗЫВЫ"
            title={
              <>
                Впечатления <span className="italic text-gold-light">пациентов</span>
              </>
            }
          />
          <div className="flex items-center gap-3">
            <span className="mr-2 font-mono text-xs text-muted">
              {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(reviews.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Предыдущий отзыв"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-gold/25 bg-surface text-ink transition-colors hover:border-gold hover:text-gold-light"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Следующий отзыв"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-gold/25 bg-surface text-ink transition-colors hover:border-gold hover:text-gold-light"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <MetallicCard className="mt-12 p-8 sm:p-12 lg:p-14">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -22 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-8">
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: current.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-gold text-gold" />
                  ))}
                  <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                    {current.dateLabel}
                  </span>
                </div>

                <Quote className="mt-6 h-8 w-8 text-gold/40" />
                <blockquote className="mt-4 font-display text-2xl leading-[1.35] text-ink sm:text-3xl lg:text-4xl">
                  «{current.comment}»
                </blockquote>
              </div>

              <div className="flex flex-col justify-between gap-6 border-t border-gold/12 pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                    Пациент
                  </p>
                  <p className="mt-1 text-lg font-medium text-ink">{current.authorName}</p>
                  {current.serviceName && (
                    <>
                      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                        Процедура
                      </p>
                      <p className="mt-1 text-sm text-ink/90">{current.serviceName}</p>
                    </>
                  )}
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                    Врач
                  </p>
                  <p className="mt-1 text-sm text-ink/90">{current.masterName}</p>
                </div>

                {current.clinicReply && (
                  <div className="rounded-xl border border-gold/15 bg-gold/[0.04] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light">
                      Ответ клиники
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">
                      {current.clinicReply}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </MetallicCard>
      </div>
    </section>
  );
}
