"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { HeroScene3D } from "@/components/landing/HeroScene3D";
import { CLINIC_INFO } from "@/lib/mock-data";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".hero-line", {
        yPercent: 112,
        opacity: 0,
        duration: 1.05,
        stagger: 0.12,
        ease: "power4.out",
      });

      gsap.from(".hero-fade", {
        y: 22,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        delay: 0.35,
        ease: "power3.out",
      });

      gsap.fromTo(
        ".hero-portrait-wrap",
        { clipPath: "inset(14% 0% 0% 0%)", scale: 1.05 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          scale: 1,
          duration: 1.25,
          delay: 0.18,
          ease: "power4.out",
        }
      );

      gsap.to(".hero-portrait-img", {
        yPercent: 10,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-void pt-28 pb-12"
    >
      {/* Full-bleed custom GLSL liquid obsidian & champagne shader */}
      <HeroScene3D />

      {/* Subtle directional vignette for crisp editorial typography contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#060608]/88 via-[#060608]/48 to-[#060608]/25"
      />

      <div className="relative z-10 mx-auto my-auto grid w-full max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:items-end lg:px-10">
        {/* Left editorial typography column */}
        <div className="lg:col-span-7 lg:pb-6">
          <h1 className="font-display text-[clamp(3.3rem,7.8vw,6.8rem)] font-normal leading-[0.94] tracking-[-0.02em] text-ink">
            <span className="block overflow-hidden">
              <span className="hero-line block">Тихая</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block gold-shimmer-text">архитектура</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block">естественной красоты</span>
            </span>
          </h1>

          <p className="hero-fade mt-8 max-w-lg text-base leading-relaxed text-ink/75 sm:text-[1.06rem]">
            Клиника эстетической косметологии на Патриарших прудах. Инъекционные и
            аппаратные протоколы, где результат считывается как ваш отдых и сияние.
          </p>

          <div className="hero-fade mt-10 flex flex-wrap items-center gap-6">
            <Link
              href="/booking"
              data-cursor="Запись"
              className="group inline-flex items-center gap-3 rounded-full bg-gold-light px-8 py-4 text-sm font-medium text-void transition-all duration-300 hover:bg-ink"
            >
              <span>Записаться на приём</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              href="/services"
              className="border-b border-ink/30 pb-1 text-sm text-ink/85 transition-colors hover:border-gold-light hover:text-gold-light"
            >
              Процедуры и стоимость
            </Link>
          </div>
        </div>

        {/* Right full-bleed framed doctor portrait */}
        <div className="hero-fade lg:col-span-5">
          <Link
            href="/masters/elena-vorontsova"
            data-cursor="Профиль"
            className="hero-portrait-wrap group relative ml-auto block aspect-[3/4] w-full max-w-md overflow-hidden rounded-[2px] border border-white/[0.12] bg-surface"
          >
            <Image
              src="/images/master-elena.jpg"
              alt="Елена Воронцова — главный врач-дерматокосметолог VELOURS Clinic"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 420px"
              className="hero-portrait-img object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060608]/92 via-[#060608]/35 to-transparent p-6">
              <p className="font-display text-2xl text-ink">Елена Воронцова</p>
              <p className="mt-0.5 text-xs text-ink/70">
                Главный врач-дерматокосметолог · стаж 14 лет
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Minimal quiet footer bar inside hero */}
      <div className="relative z-10 mx-auto mt-14 flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-white/[0.1] px-5 pt-5 text-xs text-muted sm:px-8 lg:px-10">
        <span>{CLINIC_INFO.address} · {CLINIC_INFO.hours}</span>
        <span>Рейтинг пациентов 4.98 / 5</span>
        <span>Лицензия {CLINIC_INFO.license}</span>
      </div>
    </section>
  );
}
