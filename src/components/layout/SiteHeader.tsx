"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, ArrowUpRight, UserRound } from "lucide-react";
import { CLINIC_INFO } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { MagneticButton } from "@/components/ui/MagneticButton";

const NAV_ITEMS = [
  { href: "/services", label: "Услуги" },
  { href: "/masters", label: "Специалисты" },
  { href: "/about", label: "О клинике" },
  { href: "/contacts", label: "Контакты" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          scrolled
            ? "border-b border-gold/15 bg-[#070709]/82 backdrop-blur-xl"
            : "border-b border-transparent bg-gradient-to-b from-[#070709]/70 to-transparent"
        )}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link href="/" className="group flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/35 bg-gold/5 font-display text-lg text-gold-light transition-colors group-hover:border-gold/75 group-hover:bg-gold/12">
              V
            </span>
            <div className="flex flex-col">
              <span className="font-display text-xl tracking-[0.22em] text-ink">
                {CLINIC_INFO.brand}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.28em] text-gold/80">
                Clinic · Moscow
              </span>
            </div>
          </Link>

          <nav aria-label="Основная навигация" className="hidden items-center gap-8 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative py-1 text-xs uppercase tracking-[0.18em] transition-colors",
                    active ? "text-gold-light" : "text-muted hover:text-ink"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-line"
                      className="absolute inset-x-0 -bottom-1 h-px bg-gradient-to-r from-transparent via-gold to-transparent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:border-gold/35 hover:text-ink"
            >
              <UserRound className="h-3.5 w-3.5" />
              ЛК
            </Link>
            <MagneticButton href="/booking" size="sm">
              Записаться
              <ArrowUpRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>

          <button
            type="button"
            aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/25 bg-surface/70 text-ink md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#070709]/96 px-6 pb-10 pt-28 backdrop-blur-2xl md:hidden"
          >
            <nav className="flex flex-col gap-5">
              {NAV_ITEMS.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * idx, duration: 0.35 }}
                >
                  <Link
                    href={item.href}
                    className="flex items-baseline justify-between border-b border-gold/12 pb-4 font-display text-3xl text-ink"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-xs text-gold/70">0{idx + 1}</span>
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.35 }}
              >
                <Link
                  href="/tg"
                  className="flex items-baseline justify-between border-b border-gold/12 pb-4 font-display text-3xl text-gold-light"
                >
                  <span>Telegram Mini App</span>
                  <ArrowUpRight className="h-5 w-5" />
                </Link>
              </motion.div>
            </nav>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{CLINIC_INFO.hours}</span>
                <Link href="/login" className="text-gold-light underline underline-offset-4">
                  Вход в ЛК
                </Link>
              </div>
              <MagneticButton href="/booking" size="lg" className="w-full">
                Записаться на приём
                <ArrowUpRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
