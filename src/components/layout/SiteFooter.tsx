import React from "react";
import Link from "next/link";
import { ArrowUpRight, Send } from "lucide-react";
import { CLINIC_INFO } from "@/lib/mock-data";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-gold/14 bg-[#050507] pt-20 pb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-px w-full max-w-5xl -translate-x-1/2 hairline-gold"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/2 h-72 w-[720px] -translate-x-1/2 rounded-full bg-gold/6 blur-[110px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 border-b border-gold/12 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-gold">
              {CLINIC_INFO.district} · {CLINIC_INFO.city}
            </p>
            <h3 className="mt-4 font-display text-3xl text-ink sm:text-4xl">
              Эстетическая медицина,
              <br />
              <span className="italic text-gold-light">свободная от суеты</span>
            </h3>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              {CLINIC_INFO.tagline}. Запишитесь на сайте или через единый Telegram-бот с
              персональными напоминаниями и управлением визитами.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/booking"
                className="inline-flex items-center gap-2 rounded-full bg-gold/14 border border-gold/35 px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-gold-light transition-colors hover:bg-gold/22"
              >
                Онлайн-запись
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/tg"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-ink/85 transition-colors hover:border-gold/35 hover:text-gold-light"
              >
                <Send className="h-3.5 w-3.5" />
                Mini App
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold/80">
                Навигация
              </h4>
              <ul className="mt-4 space-y-3 text-sm text-muted">
                <li>
                  <Link href="/" className="transition-colors hover:text-ink">
                    Главная
                  </Link>
                </li>
                <li>
                  <Link href="/services" className="transition-colors hover:text-ink">
                    Услуги и цены
                  </Link>
                </li>
                <li>
                  <Link href="/masters" className="transition-colors hover:text-ink">
                    Специалисты
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="transition-colors hover:text-ink">
                    О клинике
                  </Link>
                </li>
                <li>
                  <Link href="/contacts" className="transition-colors hover:text-ink">
                    Контакты
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold/80">
                Сервисы
              </h4>
              <ul className="mt-4 space-y-3 text-sm text-muted">
                <li>
                  <Link href="/booking" className="transition-colors hover:text-ink">
                    Запись онлайн
                  </Link>
                </li>
                <li>
                  <Link href="/tg" className="transition-colors hover:text-ink">
                    Telegram Mini App
                  </Link>
                </li>
                <li>
                  <a
                    href={CLINIC_INFO.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-ink"
                  >
                    @{CLINIC_INFO.telegramUsername}
                  </a>
                </li>
                <li>
                  <Link href="/login" className="transition-colors hover:text-ink">
                    Вход для врачей и админа
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h4 className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold/80">
                Контакты
              </h4>
              <ul className="mt-4 space-y-3 text-sm text-muted">
                <li>{CLINIC_INFO.address}</li>
                <li>{CLINIC_INFO.hours}</li>
                <li>
                  <a
                    href={CLINIC_INFO.phoneHref}
                    className="font-mono text-xs text-ink hover:text-gold-light"
                  >
                    {CLINIC_INFO.phone}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${CLINIC_INFO.email}`}
                    className="text-xs hover:text-gold-light"
                  >
                    {CLINIC_INFO.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 overflow-hidden text-center">
          <p
            aria-hidden="true"
            className="select-none font-display text-[clamp(3.2rem,14vw,11.5rem)] leading-[0.86] tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-b from-gold/22 via-gold/8 to-transparent"
          >
            VELOURS
          </p>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/6 pt-6 font-mono text-[11px] text-subtle sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} VELOURS Clinic. Все права защищены.</p>
          <p>Мед. лицензия № {CLINIC_INFO.license}</p>
        </div>
      </div>
    </footer>
  );
}
