import React from "react";
import type { Metadata } from "next";
import { ArrowUpRight, Car, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ClinicMapSchematic } from "@/components/landing/ContactsBand";
import { CLINIC_INFO } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Контакты",
  description:
    "Адрес, режим работы, схема проезда, телефон и Telegram-бот клиники эстетической косметологии VELOURS Clinic.",
};

export default function ContactsPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8 sm:pt-36 lg:px-10">
      <SectionHeader
        index="КОНТАКТЫ"
        title={
          <>
            Свяжитесь с <span className="italic text-gold-light">VELOURS Clinic</span>
          </>
        }
        description="Мы находимся в тихом переулке у Патриарших прудов. Для наших пациентов предусмотрен отдельный вход и valet-паркинг."
      />

      <div className="mt-12 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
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
                    Режим работы
                  </p>
                  <p className="mt-1 text-ink">{CLINIC_INFO.hours}</p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                    Телефон
                  </p>
                  <a
                    href={CLINIC_INFO.phoneHref}
                    className="mt-1 inline-block font-mono text-ink hover:text-gold-light"
                  >
                    {CLINIC_INFO.phone}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                    Email
                  </p>
                  <a
                    href={`mailto:${CLINIC_INFO.email}`}
                    className="mt-1 inline-block text-ink hover:text-gold-light"
                  >
                    {CLINIC_INFO.email}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <Car className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                    Парковка
                  </p>
                  <p className="mt-1 text-muted">
                    Закрытая парковка для пациентов во внутреннем дворе — предупредите
                    администратора за 15 минут.
                  </p>
                </div>
              </li>
            </ul>
          </MetallicCard>

          <MetallicCard className="p-7">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
              <Send className="h-3.5 w-3.5" />
              <span>Telegram-бот и Mini App</span>
            </div>
            <p className="mt-2 text-sm text-muted">
              Записывайтеcь, переносите визиты и получайте напоминания прямо в Telegram.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <MagneticButton href="/tg" size="sm">
                Открыть Mini App
                <ArrowUpRight className="h-3.5 w-3.5" />
              </MagneticButton>
              <MagneticButton href={CLINIC_INFO.telegramUrl} external variant="outline" size="sm">
                @{CLINIC_INFO.telegramUsername}
              </MagneticButton>
            </div>
          </MetallicCard>
        </div>

        <div className="lg:col-span-7">
          <ClinicMapSchematic />
        </div>
      </div>
    </div>
  );
}
