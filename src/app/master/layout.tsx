import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { MasterShell } from "@/components/master/MasterShell";

export const dynamic = "force-dynamic";

export default async function MasterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session || session.role !== "MASTER" || !session.masterId) {
    redirect("/login?next=/master");
  }

  const master = await prisma.master.findUnique({
    where: { id: session.masterId },
    select: { name: true, grade: true, slug: true },
  });

  if (!master) {
    redirect("/login?next=/master");
  }

  return (
    <MasterShell name={master.name} grade={master.grade} slug={master.slug}>
      {children}
    </MasterShell>
  );
}
