import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { CLINIC_ADVANTAGES, CLINIC_EQUIPMENT, CLINIC_INFO } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "О клинике",
  description:
    "Философия, оборудование Gold Standard и стандарты безопасности клиники эстетической косметологии VELOURS Clinic.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8 sm:pt-36 lg:px-10">
      <SectionHeader
        index="О КЛИНИКЕ"
        title={
          <>
            Медицинская эстетика как{" "}
            <span className="italic text-gold-light">форма тихой роскоши</span>
          </>
        }
        description="VELOURS Clinic объединяет доказательную дерматологию, передовые мировые аппараты и камерную атмосферу пространства на Патриарших прудах."
      />

      <div className="relative mt-12 aspect-[16/9] overflow-hidden rounded-3xl border border-gold/20 bg-surface">
        <Image
          src="/images/clinic-interior.jpg"
          alt="Пространство VELOURS Clinic"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
          <p className="font-display text-2xl text-ink sm:text-4xl">
            Камерный формат приёма без ожидания
          </p>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-void/75 px-4 py-2 font-mono text-[11px] text-gold-light backdrop-blur-md">
            <ShieldCheck className="h-3.5 w-3.5" />
            Лицензия {CLINIC_INFO.license}
          </span>
        </div>
      </div>

      <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {CLINIC_ADVANTAGES.map((item) => (
          <MetallicCard key={item.index} className="p-6">
            <span className="font-mono text-[11px] text-gold">{item.index}</span>
            <h2 className="mt-4 font-display text-2xl text-ink">{item.title}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.description}</p>
          </MetallicCard>
        ))}
      </div>

      <section className="mt-20">
        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
          <Sparkles className="h-4 w-4" />
          <span>Оборудование Gold Standard</span>
        </div>
        <h2 className="mt-3 font-display text-4xl text-ink">
          Сертифицированный парк технологий
        </h2>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {CLINIC_EQUIPMENT.map((eq) => (
            <MetallicCard key={eq.name} className="flex items-center justify-between gap-6 p-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                  {eq.origin}
                </p>
                <h3 className="mt-1 font-display text-2xl text-ink">{eq.name}</h3>
                <p className="mt-1.5 text-sm text-muted">{eq.purpose}</p>
              </div>
            </MetallicCard>
          ))}
        </div>
      </section>

      <MetallicCard className="mt-20 flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
        <div>
          <h3 className="font-display text-3xl text-ink">
            Начните с 3D-диагностики VISIA
          </h3>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Врач оценит ресурс кожи в 8 спектрах и составит прозрачный индивидуальный план.
          </p>
        </div>
        <MagneticButton href="/booking?service=visia-3d-consultation" size="lg">
          Записаться
          <ArrowUpRight className="h-4 w-4" />
        </MagneticButton>
      </MetallicCard>
    </div>
  );
}
