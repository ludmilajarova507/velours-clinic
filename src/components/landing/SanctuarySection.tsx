"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CLINIC_ADVANTAGES } from "@/lib/mock-data";

export function SanctuarySection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".sanctuary-media",
        { clipPath: "inset(10% 4% 10% 4%)", opacity: 0.7 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".sanctuary-media",
            start: "top 85%",
            end: "center 55%",
            scrub: 0.8,
          },
        }
      );

      gsap.from(".sanctuary-item", {
        y: 26,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".sanctuary-list",
          start: "top 82%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative border-t border-white/[0.06] bg-[#0a0a0d] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="sanctuary-media relative aspect-[16/9] w-full overflow-hidden rounded-[2px] bg-surface">
          <Image
            src="/images/clinic-interior.jpg"
            alt="Интерьер VELOURS Clinic на Патриарших прудах"
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/68 via-transparent to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4 sm:bottom-10 sm:left-10 sm:right-10">
            <h2 className="max-w-xl font-display text-3xl text-ink sm:text-5xl">
              Пять приватных кабинетов без ожидания и суеты
            </h2>
            <span className="text-sm text-ink/75">Отдельный вход · Valet-паркинг</span>
          </div>
        </div>

        <div className="sanctuary-list mt-16 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
          {CLINIC_ADVANTAGES.map((item) => (
            <div
              key={item.index}
              className="sanctuary-item border-t border-white/[0.12] pt-5"
            >
              <h3 className="font-display text-2xl text-ink">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
