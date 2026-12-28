"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck, UserRound } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(
      "Интерфейс входа готов. Подключение к PostgreSQL (Neon) и проверка JWT-сессий выполняются на Шаге 2."
    );
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-void px-5 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/8 blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-gold-light"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          На сайт VELOURS Clinic
        </Link>

        <MetallicCard className="p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/35 bg-gold/10 font-display text-xl text-gold-light">
              V
            </span>
            <div>
              <h1 className="font-display text-3xl text-ink">Личный кабинет</h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                ADMIN · MASTER
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm text-muted">
            Вход для администратора клиники и врачей-косметологов.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-gold"
              >
                Email
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/60" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@velours-clinic.ru"
                  className="w-full rounded-xl border border-gold/20 bg-void/75 py-3 pl-10 pr-4 text-sm text-ink placeholder:text-subtle focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-gold"
              >
                Пароль
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/60" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-gold/20 bg-void/75 py-3 pl-10 pr-4 text-sm text-ink placeholder:text-subtle focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            {statusMessage && (
              <div className="rounded-xl border border-gold/25 bg-gold/10 p-3.5 text-xs leading-relaxed text-gold-light">
                {statusMessage}
              </div>
            )}

            <MagneticButton type="submit" size="lg" className="mt-2 w-full">
              Войти
            </MagneticButton>
          </form>

          <div className="mt-6 flex items-center gap-2 border-t border-gold/12 pt-5 text-[11px] text-subtle">
            <ShieldCheck className="h-4 w-4 shrink-0 text-gold/75" />
            <span>Защищённая авторизация JWT в httpOnly cookie с RBAC-изоляцией.</span>
          </div>
        </MetallicCard>
      </div>
    </main>
  );
}
