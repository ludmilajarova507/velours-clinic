"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { PublicReview } from "@/lib/public-data";

const CASE_IMAGES = [
  {
    src: "/images/portfolio-glow.jpg",
    title: "Качество и сияние кожи",
    subtitle: "Сочетание BBL Hero и биоремоделирования Profhilo",
  },
  {
    src: "/images/portfolio-contour.jpg",
    title: "Гармония овала и профиля",
    subtitle: "Ультразвуковой SMAS-лифтинг Ultraformer MPT",
  },
];

export function ResultsAndVoices({ reviews }: { reviews: PublicReview[] }) {
  const [idx, setIdx] = useState(0);
  if (reviews.length === 0) return null;

  const safeIdx = idx % reviews.length;
  const current = reviews[safeIdx];
  const activeCase = CASE_IMAGES[safeIdx % CASE_IMAGES.length];

  return (
    <section className="relative border-t border-white/[0.06] bg-[#0a0a0d] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          {/* Visual result plate */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-surface">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeCase.src}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="relative h-full w-full"
                >
                  <Image
                    src={activeCase.src}
                    alt={activeCase.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060608]/88 via-[#060608]/25 to-transparent p-6">
                <p className="font-display text-2xl text-ink">{activeCase.title}</p>
                <p className="mt-0.5 text-xs text-ink/75">{activeCase.subtitle}</p>
              </div>
            </div>
          </div>

          {/* Editorial patient voice */}
          <div className="lg:col-span-7 lg:pl-8">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.1] pb-5">
              <h2 className="font-display text-3xl text-ink sm:text-4xl">
                Впечатления пациентов
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Предыдущий отзыв"
                  onClick={() =>
                    setIdx((prev) => (prev - 1 + reviews.length) % reviews.length)
                  }
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 text-ink transition-colors hover:border-gold-light hover:text-gold-light"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Следующий отзыв"
                  onClick={() => setIdx((prev) => (prev + 1) % reviews.length)}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 text-ink transition-colors hover:border-gold-light hover:text-gold-light"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.32 }}
                className="pt-8"
              >
                <blockquote className="font-display text-2xl leading-[1.32] text-ink sm:text-3xl lg:text-[2.25rem]">
                  «{current.comment}»
                </blockquote>

                <div className="mt-8 flex flex-wrap items-baseline justify-between gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gold-light">{current.authorName}</span>
                    {current.serviceName && (
                      <span className="text-muted"> — {current.serviceName}</span>
                    )}
                  </div>
                  <span className="text-xs text-subtle">
                    Врач: {current.masterName} · {current.dateLabel}
                  </span>
                </div>

                {current.clinicReply && (
                  <p className="mt-5 border-l border-gold/40 pl-4 text-xs leading-relaxed text-muted">
                    {current.clinicReply}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
