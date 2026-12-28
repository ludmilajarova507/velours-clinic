"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const MANIFESTO =
  "Мы создаём косметологию тишины и точности — где работа врача остаётся незаметной, а в зеркале отражается только ваш отдых, плотность кожи и спокойная уверенность.";

export function ManifestoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const words = MANIFESTO.split(" ");

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".manifesto-word",
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.06,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 78%",
            end: "bottom 52%",
            scrub: 0.6,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative border-t border-white/[0.06] bg-void py-28 sm:py-36 lg:py-44"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <p className="font-display text-[clamp(2rem,4.6vw,4.1rem)] font-normal leading-[1.18] tracking-[-0.015em] text-ink">
          {words.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className="manifesto-word mr-[0.26em] inline-block"
            >
              {word}
            </span>
          ))}
        </p>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-sm text-muted">
          <span>Москва, Патриаршие пруды</span>
          <span>Приём ведут врачи-дерматовенерологи со стажем от 7 до 14 лет</span>
        </div>
      </div>
    </section>
  );
}
