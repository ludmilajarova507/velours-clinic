import React from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Phone, Send } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { CLINIC_INFO } from "@/lib/mock-data";

export function ClinicMapSchematic() {
  return (
    <div className="relative h-full min-h-[340px] overflow-hidden rounded-2xl border border-gold/18 bg-[#0b0b10]">
      <svg
        viewBox="0 0 800 500"
        className="h-full w-full object-cover"
        aria-label="Схема расположения VELOURS Clinic на Патриарших прудах"
      >
        <defs>
          <radialGradient id="pinGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EFE0C6" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#D8B98A" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0B0B10" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="500" fill="#0B0B10" />
        {/* Stylized street grid */}
        <g stroke="rgba(216,185,138,0.12)" strokeWidth="1.5">
          <path d="M0 110 L800 75" />
          <path d="M0 240 L800 205" />
          <path d="M0 375 L800 345" />
          <path d="M160 0 L195 500" />
          <path d="M390 0 L415 500" />
          <path d="M620 0 L645 500" />
        </g>
        {/* Main avenues */}
        <g stroke="rgba(239,224,198,0.22)" strokeWidth="5">
          <path d="M0 240 L800 205" />
          <path d="M390 0 L415 500" />
        </g>
        {/* Patriarch's Pond shape */}
        <rect
          x="230"
          y="270"
          width="135"
          height="78"
          rx="12"
          fill="#14191F"
          stroke="rgba(216,185,138,0.25)"
          strokeWidth="1"
        />
        <text
          x="297"
          y="314"
          textAnchor="middle"
          fill="rgba(216,185,138,0.6)"
          fontSize="10"
          fontFamily="monospace"
          letterSpacing="2"
        >
          ПАТРИАРШИЕ ПРУДЫ
        </text>
        {/* Street labels */}
        <text x="45" y="226" fill="#A6A096" fontSize="11" fontFamily="monospace" letterSpacing="2">
          УЛ. МАЛАЯ БРОННАЯ
        </text>
        <text x="530" y="196" fill="#A6A096" fontSize="11" fontFamily="monospace" letterSpacing="2">
          УЛ. СПИРИДОНОВКА
        </text>
        <text
          x="655"
          y="390"
          fill="rgba(239,224,198,0.55)"
          fontSize="10"
          fontFamily="monospace"
          letterSpacing="2"
        >
          М. ПУШКИНСКАЯ
        </text>
        <circle cx="678" cy="368" r="5" fill="#D8B98A" />

        {/* Clinic Pin */}
        <circle cx="404" cy="222" r="88" fill="url(#pinGlow)" />
        <circle cx="404" cy="222" r="26" fill="none" stroke="rgba(239,224,198,0.4)" strokeWidth="1" />
        <circle cx="404" cy="222" r="9" fill="#EFE0C6" />
        <rect
          x="426"
          y="196"
          width="162"
          height="46"
          rx="10"
          fill="#0F0F14"
          stroke="rgba(216,185,138,0.55)"
          strokeWidth="1"
        />
        <text
          x="442"
          y="218"
          fill="#EFE0C6"
          fontSize="13"
          fontFamily="Georgia, serif"
          letterSpacing="2.5"
        >
          VELOURS
        </text>
        <text x="442" y="233" fill="#A6A096" fontSize="9.5" fontFamily="monospace">
          М. Бронная, 24 стр. 2
        </text>
      </svg>

      <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/18 bg-void/82 px-4 py-3 backdrop-blur-md">
        <span className="font-mono text-[11px] text-ink/90">{CLINIC_INFO.metro}</span>
        <a
          href="https://yandex.ru/maps/?text=Москва%20Малая%20Бронная%2024"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-gold-light hover:underline"
        >
          Маршрут
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}

export function ContactsBand() {
  return (
    <section className="relative border-t border-gold/10 bg-[#08080b] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeader
          index="05 / КОНТАКТЫ"
          title={
            <>
              Ждём вас на <span className="italic text-gold-light">Патриарших</span>
            </>
          }
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <MetallicCard className="p-7">
              <ul className="space-y-5 text-sm">
                <li className="flex items-start gap-3.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                      Адрес
                    </p>
                    <p className="mt-1 text-ink">
                      {CLINIC_INFO.city}, {CLINIC_INFO.address}
                    </p>
                    <p className="text-xs text-muted">{CLINIC_INFO.metro}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                      Часы работы
                    </p>
                    <p className="mt-1 text-ink">{CLINIC_INFO.hours}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                      Консьерж-сервис
                    </p>
                    <a
                      href={CLINIC_INFO.phoneHref}
                      className="mt-1 inline-block font-mono text-ink hover:text-gold-light"
                    >
                      {CLINIC_INFO.phone}
                    </a>
                  </div>
                </li>
              </ul>
            </MetallicCard>

            <MetallicCard className="p-7">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                <Send className="h-3.5 w-3.5" />
                <span>Telegram Concierge</span>
              </div>
              <h3 className="mt-3 font-display text-2xl text-ink">
                Управляйте визитами в Telegram
              </h3>
              <p className="mt-2 text-sm text-muted">
                Мгновенная запись в Mini App, напоминания за 24 ч и 1 ч, перенос и отмена в один
                клик.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <MagneticButton href="/tg" size="sm">
                  Открыть Mini App
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </MagneticButton>
                <Link
                  href="/contacts"
                  className="inline-flex items-center gap-1 rounded-full border border-white/14 px-4 py-2 text-xs uppercase tracking-[0.14em] text-ink/85 hover:border-gold/40 hover:text-gold-light"
                >
                  Все контакты
                </Link>
              </div>
            </MetallicCard>
          </div>

          <div className="lg:col-span-7">
            <ClinicMapSchematic />
          </div>
        </div>
      </div>
    </section>
  );
}
