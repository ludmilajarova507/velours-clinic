import React from "react";
import { getPublicMastersData, getPublicServicesData } from "@/lib/public-data";
import { MiniAppClient } from "@/components/tg/MiniAppClient";

export const dynamic = "force-dynamic";

export default async function TelegramMiniAppPage() {
  const [{ services }, masters] = await Promise.all([
    getPublicServicesData(),
    getPublicMastersData(),
  ]);

  return <MiniAppClient services={services} masters={masters} />;
}
