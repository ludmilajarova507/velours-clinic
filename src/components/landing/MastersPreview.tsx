"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, Star, Calendar } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import type { PublicMasterCard } from "@/lib/public-data";

interface MastersPreviewProps {
  masters: PublicMasterCard[];
}

export function MastersPreview({ masters }: MastersPreviewProps) {
  return (
    <section className="relative border-t border-gold/10 bg-[#08080b] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeader
            index="03 / КОМАНДА"
            title={
              <>
                Врачи-дерматологи{" "}
                <span className="italic text-gold-light">экспертного уровня</span>
              </>
            }
            description="Каждый специалист ведёт персональное портфолио кейсов и принимает по гибкому расписанию с моментальной онлайн-записью."
          />
          <MagneticButton href="/masters" variant="outline">
            Все специалисты
            <ArrowUpRight className="h-4 w-4" />
          </MagneticButton>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {masters.map((master, idx) => (
            <motion.div
              key={master.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08, duration: 0.6 }}
            >
              <MetallicCard className="group flex h-full flex-col overflow-hidden">
                <Link href={`/masters/${master.slug}`} className="block overflow-hidden">
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-elevated">
                    <Image
                      src={master.photoUrl}
                      alt={master.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f14] via-transparent to-transparent" />
                    <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-gold/30 bg-void/75 px-2.5 py-1 font-mono text-[11px] text-gold-light backdrop-blur-md">
                      <Star className="h-3 w-3 fill-gold text-gold" />
                      {master.rating.toFixed(2)}
                    </div>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                    Стаж {master.experienceYears} лет
                  </p>
                  <Link href={`/masters/${master.slug}`}>
                    <h3 className="mt-1.5 font-display text-2xl text-ink transition-colors group-hover:text-gold-light">
                      {master.name}
                    </h3>
                  </Link>
                  <p className="mt-1 text-xs text-muted">{master.grade}</p>

                  <div className="mt-4 flex items-center gap-1.5 rounded-lg border border-gold/12 bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-ink/90">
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
                      Запись
                    </Link>
                  </div>
                </div>
              </MetallicCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
