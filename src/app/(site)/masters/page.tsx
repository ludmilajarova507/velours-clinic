import React from "react";
import type { Metadata } from "next";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MastersGrid } from "@/components/masters/MastersGrid";
import { getPublicMastersData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Специалисты",
  description:
    "Команда врачей-дерматокосметологов VELOURS Clinic: специализации, стаж, рейтинг, портфолио и ближайшие свободные окна.",
};

export default async function MastersPage() {
  const masters = await getPublicMastersData();

  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8 sm:pt-36 lg:px-10">
      <SectionHeader
        index="КОМАНДА ВРАЧЕЙ"
        title={
          <>
            Наши <span className="italic text-gold-light">специалисты</span>
          </>
        }
        description="Врачи-дерматовенерологи с международной практикой. Откройте профиль, чтобы посмотреть портфолио кейсов, отзывы и ближайшие свободные слоты."
      />
      <MastersGrid masters={masters} />
    </section>
  );
}
