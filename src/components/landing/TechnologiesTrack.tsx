"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";

const TECHNOLOGIES = [
  {
    name: "Ultraformer MPT",
    origin: "Южная Корея",
    summary: "Микроимпульсный SMAS-лифтинг без реабилитации и следов на коже.",
    href: "/booking?service=smas-ultraformer-mpt",
    image: "/images/portfolio-contour.jpg",
  },
  {
    name: "Sciton BBL Hero",
    origin: "США",
    summary: "Широкополосный свет нового поколения для чистого тона и сияния кожи.",
    href: "/booking?service=bbl-hero-photorejuvenation",
    image: "/images/portfolio-glow.jpg",
  },
  {
    name: "InMode Morpheus8",
    origin: "Израиль",
    summary: "Фракционный микроигольчатый RF-лифтинг для плотности и чёткого овала.",
    href: "/booking?service=morpheus8-rf-lifting",
    image: "/images/clinic-interior.jpg",
  },
  {
    name: "Canfield VISIA 3D",
    origin: "США",
    summary: "Диагностика пигмента, пор, сосудов и ресурса кожи в 8 оптических спектрах.",
    href: "/booking?service=visia-3d-consultation",
    image: "/images/clinic-ritual.jpg",
  },
];

export function TechnologiesTrack() {
  const wrapperRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      const track = trackRef.current;
      const wrapper = wrapperRef.current;
      if (!track || !wrapper) return;

      const getScrollAmount = () => -(track.scrollWidth - window.innerWidth + 120);

      gsap.to(track, {
        x: getScrollAmount,
        ease: "none",
        scrollTrigger: {
          trigger: wrapper,
          start: "top top",
          end: () => `+=${Math.abs(getScrollAmount())}`,
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={wrapperRef}
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#0a0a0d] py-20 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:py-0"
    >
      <div className="mx-auto mb-10 w-full max-w-7xl px-5 sm:px-8 lg:mb-12 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl font-normal text-ink sm:text-6xl">
            Технологии Gold Standard
          </h2>
          <p className="max-w-sm text-sm text-muted">
            Оригинальный сертифицированный парк аппаратов из США, Израиля и Южной Кореи.
          </p>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex flex-col gap-8 px-5 sm:px-8 lg:w-max lg:flex-row lg:gap-10 lg:px-12"
      >
        {TECHNOLOGIES.map((tech) => (
          <Link
            key={tech.name}
            href={tech.href}
            data-cursor="Подробнее"
            className="group relative block aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-white/[0.1] bg-surface lg:h-[58vh] lg:w-[44vw]"
          >
            <Image
              src={tech.image}
              alt={tech.name}
              fill
              sizes="(max-width: 1024px) 100vw, 44vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/92 via-[#060608]/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9">
              <p className="text-xs text-gold-light">{tech.origin}</p>
              <div className="mt-1 flex items-end justify-between gap-4">
                <h3 className="font-display text-3xl text-ink sm:text-4xl">
                  {tech.name}
                </h3>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-gold-light transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </div>
              <p className="mt-2 max-w-md text-sm text-ink/75">{tech.summary}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
