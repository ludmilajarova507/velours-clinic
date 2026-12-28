import React from "react";
import { HeroSection } from "@/components/landing/HeroSection";
import { PhilosophySection } from "@/components/landing/PhilosophySection";
import { ServicesShowcase } from "@/components/landing/ServicesShowcase";
import { MastersPreview } from "@/components/landing/MastersPreview";
import { ReviewsCarousel } from "@/components/landing/ReviewsCarousel";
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
      <PhilosophySection />
      <ServicesShowcase categories={categories} services={services} />
      <MastersPreview masters={masters} />
      <ReviewsCarousel reviews={reviews} />
      <ContactsBand />
    </>
  );
}
