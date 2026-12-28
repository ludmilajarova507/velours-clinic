"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { CLINIC_INFO } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/services", label: "Услуги" },
  { href: "/masters", label: "Врачи" },
  { href: "/about", label: "О клинике" },
  { href: "/contacts", label: "Контакты" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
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
            ? "border-b border-white/[0.08] bg-[#060608]/82 backdrop-blur-xl"
            : "border-b border-transparent bg-gradient-to-b from-[#060608]/65 to-transparent"
        )}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link href="/" className="group flex items-baseline gap-2.5">
            <span className="font-display text-2xl tracking-[0.22em] text-ink">
              {CLINIC_INFO.brand}
            </span>
            <span className="hidden text-xs text-muted sm:inline">Clinic</span>
          </Link>

          <nav aria-label="Основная навигация" className="hidden items-center gap-9 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-sm transition-colors",
                    active ? "text-gold-light" : "text-ink/80 hover:text-ink"
                  )}
                >
                  <span className="text-roll">
                    <span>{item.label}</span>
                    <span aria-hidden="true">{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-6 md:flex">
            <Link
              href="/login"
              className="text-sm text-muted transition-colors hover:text-ink"
            >
              Кабинет
            </Link>
            <Link
              href="/booking"
              className="group relative inline-flex items-center overflow-hidden rounded-full bg-gold-light px-6 py-2.5 text-sm font-medium text-void transition-colors hover:bg-ink"
            >
              <span className="text-roll">
                <span>Записаться</span>
                <span aria-hidden="true" className="!text-void">
                  Записаться
                </span>
              </span>
            </Link>
          </div>

          <button
            type="button"
            aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-surface/70 text-ink md:hidden"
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
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#060608]/98 px-6 pb-10 pt-28 backdrop-blur-2xl md:hidden"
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
                    className="block border-b border-white/10 pb-4 font-display text-4xl text-ink"
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.35 }}
              >
                <Link
                  href="/tg"
                  className="block border-b border-white/10 pb-4 font-display text-4xl text-gold-light"
                >
                  Telegram Mini App
                </Link>
              </motion.div>
            </nav>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{CLINIC_INFO.hours}</span>
                <Link href="/login" className="text-gold-light underline underline-offset-4">
                  Вход в кабинет
                </Link>
              </div>
              <Link
                href="/booking"
                className="block w-full rounded-full bg-gold-light py-4 text-center text-sm font-medium text-void"
              >
                Записаться на приём
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
