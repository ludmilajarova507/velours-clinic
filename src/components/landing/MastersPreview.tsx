"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { PublicMasterCard } from "@/lib/public-data";
import { cn } from "@/lib/utils";

interface MastersPreviewProps {
  masters: PublicMasterCard[];
}

export function MastersPreview({ masters }: MastersPreviewProps) {
  return (
    <section className="relative border-t border-white/[0.06] bg-void py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-normal text-ink sm:text-6xl">
              Врачи клиники
            </h2>
            <p className="mt-4 text-base text-muted">
              Каждый специалист ведёт портфолио кейсов и открыт для прямой онлайн-записи.
            </p>
          </div>
          <Link
            href="/masters"
            className="inline-flex items-center gap-2 border-b border-gold/40 pb-1 text-sm text-gold-light transition-colors hover:border-ink hover:text-ink"
          >
            <span>Все специалисты</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {masters.map((master, idx) => (
            <motion.article
              key={master.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08, duration: 0.7 }}
              className={cn("group flex flex-col", idx % 2 === 1 && "lg:mt-12")}
            >
              <Link
                href={`/masters/${master.slug}`}
                data-cursor="Профиль"
                className="relative block aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-surface"
              >
                <Image
                  src={master.photoUrl}
                  alt={master.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/60 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-ink/90">
                  <span>{master.nextSlotLabel}</span>
                  <span className="font-mono">★ {master.rating.toFixed(2)}</span>
                </div>
              </Link>

              <div className="pt-5">
                <Link href={`/masters/${master.slug}`}>
                  <h3 className="font-display text-3xl text-ink transition-colors group-hover:text-gold-light">
                    {master.name}
                  </h3>
                </Link>
                <p className="mt-1 text-sm text-muted">
                  {master.grade} · {master.experienceYears} лет стажа
                </p>

                <div className="mt-4 flex items-center gap-5 text-xs">
                  <Link
                    href={`/masters/${master.slug}`}
                    className="text-ink/80 underline-offset-4 hover:text-gold-light hover:underline"
                  >
                    Профиль и кейсы
                  </Link>
                  <Link
                    href={`/booking?master=${master.slug}`}
                    className="text-gold-light underline-offset-4 hover:text-ink hover:underline"
                  >
                    Записаться
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
