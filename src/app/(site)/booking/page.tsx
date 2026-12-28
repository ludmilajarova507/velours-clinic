import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { getPublicMastersData, getPublicServicesData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Онлайн-запись",
  description:
    "Пошаговая онлайн-запись на процедуры в VELOURS Clinic с выбором врача, свободного слота и напоминаниями в Telegram.",
};

function BookingFallback() {
  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-12">
      <div className="h-[460px] animate-pulse rounded-2xl border border-gold/14 bg-surface lg:col-span-8" />
      <div className="h-[280px] animate-pulse rounded-2xl border border-gold/14 bg-surface lg:col-span-4" />
    </div>
  );
}

export default async function BookingPage() {
  const [{ categories, services }, masters] = await Promise.all([
    getPublicServicesData(),
    getPublicMastersData(),
  ]);

  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8 sm:pt-36 lg:px-10">
      <SectionHeader
        index="ОНЛАЙН-ЗАПИСЬ"
        title={
          <>
            Забронируйте <span className="italic text-gold-light">ваш визит</span>
          </>
        }
        description="Выберите процедуру, врача-косметолога и удобное время. После подтверждения вы сможете подключить уведомления в Telegram."
      />
      <Suspense fallback={<BookingFallback />}>
        <BookingWizard
          categories={categories}
          services={services}
          masters={masters}
        />
      </Suspense>
    </section>
  );
}
