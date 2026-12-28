import React from "react";
import type { Metadata } from "next";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ServicesCatalog } from "@/components/services/ServicesCatalog";

export const metadata: Metadata = {
  title: "Услуги и цены",
  description:
    "Каталог инъекционных, аппаратных, эстетических и уходовых процедур клиники VELOURS Clinic с длительностью и ценами.",
};

export default function ServicesPage() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8 sm:pt-36 lg:px-10">
      <SectionHeader
        index="ПРОТОКОЛЫ И ЦЕНЫ"
        title={
          <>
            Каталог <span className="italic text-gold-light">процедур</span>
          </>
        }
        description="Все процедуры выполняются на сертифицированном оборудовании оригинальными препаратами. Выберите услугу, чтобы перейти к записи с предвыбором протокола."
      />
      <ServicesCatalog />
    </section>
  );
}
