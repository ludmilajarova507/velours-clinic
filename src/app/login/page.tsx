"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Lock, ShieldCheck, UserRound } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json()) as {
        error?: string;
        user?: { role: "ADMIN" | "MASTER" };
      };

      if (!response.ok || !data.user) {
        setErrorMessage(data.error ?? "Не удалось выполнить вход");
        return;
      }

      const fallbackTarget = data.user.role === "ADMIN" ? "/admin" : "/master";
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : fallbackTarget;

      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMessage("Ошибка сети. Попробуйте ещё раз.");
    } finally {
      setLoading(false);
    }
  };

  return (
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
            autoComplete="email"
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-gold/20 bg-void/75 py-3 pl-10 pr-4 text-sm text-ink placeholder:text-subtle focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-xs leading-relaxed text-[#f0b4b4]">
          {errorMessage}
        </div>
      )}

      <MagneticButton type="submit" size="lg" disabled={loading} className="mt-2 w-full">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Проверка...
          </>
        ) : (
          "Войти"
        )}
      </MagneticButton>
    </form>
  );
}

export default function LoginPage() {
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

          <Suspense
            fallback={<div className="mt-6 h-52 animate-pulse rounded-xl bg-white/5" />}
          >
            <LoginForm />
          </Suspense>

          <div className="mt-6 flex items-center gap-2 border-t border-gold/12 pt-5 text-[11px] text-subtle">
            <ShieldCheck className="h-4 w-4 shrink-0 text-gold/75" />
            <span>Защищённая авторизация JWT в httpOnly cookie с RBAC-изоляцией.</span>
          </div>
        </MetallicCard>
      </div>
    </main>
  );
}
