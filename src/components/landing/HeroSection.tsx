"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowUpRight, Sparkles, Star, Clock, ShieldCheck } from "lucide-react";
import { HeroScene3D } from "@/components/landing/HeroScene3D";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { CLINIC_INFO } from "@/lib/mock-data";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".hero-reveal", {
        y: 34,
        opacity: 0,
        duration: 1.05,
        stagger: 0.11,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-void pt-28 pb-10"
    >
      {/* Ambient studio lighting gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_40%,rgba(216,185,138,0.14),transparent_56%),radial-gradient(ellipse_at_15%_20%,rgba(239,224,198,0.06),transparent_42%)]"
      />

      {/* Subtle vertical architectural grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto max-w-7xl border-x border-white/[0.03]"
      >
        <div className="hidden h-full grid-cols-4 lg:grid">
          <div className="border-r border-white/[0.03]" />
          <div className="border-r border-white/[0.03]" />
          <div className="border-r border-white/[0.03]" />
          <div />
        </div>
      </div>

      {/* 3D WebGL Sculpture */}
      <HeroScene3D />

      {/* Foreground gradient scrim for razor-sharp readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-void/90 via-void/52 to-transparent lg:via-void/38"
      />

      <div className="relative z-10 mx-auto my-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <div className="hero-reveal mb-7 inline-flex items-center gap-2.5 rounded-full border border-gold/28 bg-[#0f0f14]/65 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-gold-light backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span>{CLINIC_INFO.district} · Эстетическая медицина</span>
          </div>

          <h1 className="hero-reveal font-display text-[clamp(3rem,7.2vw,6.4rem)] font-normal leading-[0.94] tracking-[-0.02em] text-ink">
            Искусство
            <br />
            <span className="italic gold-shimmer-text">безупречной</span>
            <br />
            эстетики
          </h1>

          <p className="hero-reveal mt-7 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Приватная клиника косметологии с врачами-дерматологами экспертного уровня.
            Инъекционные и аппаратные протоколы, где результат считывается как естественное
            сияние и отдых.
          </p>

          <div className="hero-reveal mt-10 flex flex-wrap items-center gap-4">
            <MagneticButton href="/booking" size="lg">
              Записаться на приём
              <ArrowUpRight className="h-4 w-4" />
            </MagneticButton>
            <MagneticButton href="/services" variant="outline" size="lg">
              Изучить протоколы
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* Bottom metrics strip */}
      <div className="relative z-10 mx-auto mt-14 w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="hero-reveal grid grid-cols-2 gap-4 rounded-2xl border border-gold/16 bg-[#0b0b10]/72 p-5 backdrop-blur-xl sm:grid-cols-4 sm:gap-6 sm:p-6">
          <div className="flex items-start gap-3">
            <Star className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="font-mono text-lg text-ink">4.98 / 5</p>
              <p className="text-[11px] text-muted">370+ проверенных отзывов</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="font-mono text-lg text-ink">10+ лет</p>
              <p className="text-[11px] text-muted">Средний стаж врачей</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="font-mono text-lg text-ink">Сегодня, 14:00</p>
              <p className="text-[11px] text-muted">Ближайшее свободное окно</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="font-mono text-lg text-ink">Gold Standard</p>
              <p className="text-[11px] text-muted">Ultraformer MPT · BBL Hero</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
