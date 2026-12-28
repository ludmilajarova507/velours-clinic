import React from "react";
import { HeroSection } from "@/components/landing/HeroSection";
import { PhilosophySection } from "@/components/landing/PhilosophySection";
import { ServicesShowcase } from "@/components/landing/ServicesShowcase";
import { MastersPreview } from "@/components/landing/MastersPreview";
import { ReviewsCarousel } from "@/components/landing/ReviewsCarousel";
import { ContactsBand } from "@/components/landing/ContactsBand";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PhilosophySection />
      <ServicesShowcase />
      <MastersPreview />
      <ReviewsCarousel />
      <ContactsBand />
    </>
  );
}
