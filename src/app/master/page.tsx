import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, Calendar, FileText, Image as ImageIcon } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { MetallicCard } from "@/components/ui/MetallicCard";

export const dynamic = "force-dynamic";

export default async function MasterHomePage() {
  const session = await getSession();
  if (!session || session.role !== "MASTER") {
    redirect("/login?next=/master");
  }

  const modules = [
    { icon: Calendar, title: "Мои записи", desc: "Сегодня, неделя и календарь приёмов" },
    { icon: FileText, title: "Карточки клиентов", desc: "История визитов и клинические заметки" },
    { icon: ImageIcon, title: "Портфолио", desc: "Описание профиля и кейсы До / После" },
    { icon: BarChart3, title: "Личная статистика", desc: "Выручка, рейтинг, возвращаемость" },
  ];

  return (
    <main className="min-h-screen bg-void px-5 py-10 text-ink sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gold/14 pb-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
              Кабинет специалиста · RBAC: MASTER
            </p>
            <h1 className="mt-1 font-display text-4xl text-ink">{session.name}</h1>
            <p className="mt-1 text-xs text-muted">
              {session.email} · ID профиля: {session.masterId ?? "—"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-full border border-white/12 px-4 py-2 text-xs uppercase tracking-[0.14em] text-muted hover:text-ink"
            >
              На сайт
            </Link>
            <LogoutButton />
          </div>
        </header>

        <div className="mt-8 rounded-2xl border border-gold/20 bg-gold/[0.06] p-5 text-sm text-gold-light">
          Авторизация и изоляция маршрута `/master` работают. Полноценный кабинет врача с
          расписанием, заметками, портфолио и статистикой будет собран на Шаге 5.
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {modules.map(({ icon: Icon, title, desc }) => (
            <MetallicCard key={title} className="p-6">
              <Icon className="h-5 w-5 text-gold" />
              <h2 className="mt-4 font-display text-2xl text-ink">{title}</h2>
              <p className="mt-1.5 text-sm text-muted">{desc}</p>
            </MetallicCard>
          ))}
        </div>
      </div>
    </main>
  );
}
