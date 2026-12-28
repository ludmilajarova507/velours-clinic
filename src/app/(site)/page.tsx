import React from "react";
import { HeroSection } from "@/components/landing/HeroSection";
import { ManifestoSection } from "@/components/landing/ManifestoSection";
import { SanctuarySection } from "@/components/landing/SanctuarySection";
import { ServicesShowcase } from "@/components/landing/ServicesShowcase";
import { TechnologiesTrack } from "@/components/landing/TechnologiesTrack";
import { MastersPreview } from "@/components/landing/MastersPreview";
import { ResultsAndVoices } from "@/components/landing/ResultsAndVoices";
import { ContactsBand } from "@/components/landing/ContactsBand";
import {
  getPublicMastersData,
  getPublicReviews,
  getPublicServicesData,
} from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ categories, services }, masters, reviews] = await Promise.all([
    getPublicServicesData(),
    getPublicMastersData(),
    getPublicReviews(6),
  ]);

  return (
    <>
      <HeroSection />
      <ManifestoSection />
      <SanctuarySection />
      <ServicesShowcase categories={categories} services={services} />
      <TechnologiesTrack />
      <MastersPreview masters={masters} />
      <ResultsAndVoices reviews={reviews} />
      <ContactsBand />
    </>
  );
}
