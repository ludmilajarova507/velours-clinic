import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMasterBySlug,
  getReviewsForMaster,
  getServicesForMaster,
  MASTERS,
} from "@/lib/mock-data";
import { MasterProfileClient } from "@/components/masters/MasterProfileClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return MASTERS.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const master = getMasterBySlug(slug);
  if (!master) return { title: "Специалист не найден" };
  return {
    title: `${master.name} — ${master.grade}`,
    description: master.bio,
  };
}

export default async function MasterDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const master = getMasterBySlug(slug);
  if (!master) notFound();

  const services = getServicesForMaster(master);
  const reviews = getReviewsForMaster(master.slug);

  return <MasterProfileClient master={master} services={services} reviews={reviews} />;
}
