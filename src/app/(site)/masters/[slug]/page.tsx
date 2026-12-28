import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicMasterDetail } from "@/lib/public-data";
import { MasterProfileClient } from "@/components/masters/MasterProfileClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const master = await getPublicMasterDetail(slug);
  if (!master) return { title: "Специалист не найден" };
  return {
    title: `${master.name} — ${master.grade}`,
    description: master.bio,
  };
}

export default async function MasterDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const master = await getPublicMasterDetail(slug);
  if (!master) notFound();

  return <MasterProfileClient master={master} />;
}
