"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { CLINIC_ADVANTAGES } from "@/lib/mock-data";

export function PhilosophySection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".phil-card", {
        y: 36,
        opacity: 0,
        duration: 0.85,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".phil-grid",
          start: "top 80%",
          once: true,
        },
      });

      gsap.to(".phil-parallax-img", {
        yPercent: -6,
        ease: "none",
        scrollTrigger: {
          trigger: ".phil-media",
          start: "top bottom",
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
      className="relative overflow-hidden border-t border-gold/10 bg-[#08080b] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <SectionHeader
              index="01 / ФИЛОСОФИЯ"
              title={
                <>
                  Тишина, наука и{" "}
                  <span className="italic text-gold-light">уважение к природе лица</span>
                </>
              }
              description="Мы создали пространство без клише медицинских центров: приглушённый архитектурный свет, закрытые кабинеты, оригинальные аппараты и протоколы, построенные на точной диагностике кожи."
            />

            <div className="phil-media relative mt-10 aspect-[16/10] overflow-hidden rounded-2xl border border-gold/18 bg-surface">
              <Image
                src="/images/clinic-interior.svg"
                alt="Интерьер VELOURS Clinic"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="phil-parallax-img scale-110 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-void/75 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold-light">
                    Пространство
                  </p>
                  <p className="mt-1 font-display text-2xl text-ink">
                    5 приватных кабинетов на Патриарших
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="phil-grid grid gap-4 sm:grid-cols-2 lg:col-span-6 lg:pt-12">
            {CLINIC_ADVANTAGES.map((item) => (
              <MetallicCard key={item.index} className="phil-card p-6 sm:p-7">
                <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">
                  {item.index}
                </span>
                <h3 className="mt-5 font-display text-2xl leading-tight text-ink">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.description}</p>
              </MetallicCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
