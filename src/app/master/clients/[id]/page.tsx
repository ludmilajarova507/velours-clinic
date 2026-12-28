import React from "react";
import { MasterClientDetail } from "@/components/master/MasterClientDetail";

export default async function MasterClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MasterClientDetail clientId={id} />;
}
