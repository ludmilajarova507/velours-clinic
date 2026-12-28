"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Clock,
  ExternalLink,
  Menu,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/admin", label: "Аналитика", icon: BarChart3, exact: true },
  { href: "/admin/bookings", label: "Записи", icon: CalendarDays },
  { href: "/admin/masters", label: "Специалисты", icon: Users },
  { href: "/admin/services", label: "Услуги", icon: Sparkles },
  { href: "/admin/schedule", label: "Расписание", icon: Clock },
  { href: "/admin/reviews", label: "Отзывы", icon: MessageSquare },
];

export function AdminShell({
  userName,
  userEmail,
  children,
}: {
  userName: string;
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen bg-void text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gold/14 bg-[#09090d] lg:flex">
        <div className="flex h-20 items-center gap-3 border-b border-gold/12 px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/35 bg-gold/10 font-display text-lg text-gold-light">
            V
          </span>
          <div>
            <p className="font-display text-lg tracking-[0.16em] text-ink">VELOURS</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-gold">
              Admin Panel
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {NAV_LINKS.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors",
                  active
                    ? "border border-gold/35 bg-gold/12 text-gold-light"
                    : "border border-transparent text-muted hover:bg-white/[0.03] hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-gold/12 p-4">
          <div className="rounded-xl border border-white/8 bg-surface/60 p-3">
            <p className="truncate text-xs font-medium text-ink">{userName}</p>
            <p className="truncate font-mono text-[10px] text-muted">{userEmail}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-gold-light"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              На сайт
            </Link>
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gold/14 bg-[#09090d]/92 px-4 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Меню"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold/25 text-ink"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <span className="font-display text-lg tracking-[0.14em]">VELOURS Admin</span>
          </div>
          <LogoutButton />
        </header>

        {mobileOpen && (
          <nav className="border-b border-gold/14 bg-[#0b0b10] p-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map(({ href, label, icon: Icon, exact }) => {
                const active = isActive(href, exact);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs",
                      active
                        ? "border-gold/40 bg-gold/12 text-gold-light"
                        : "border-white/10 text-muted"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
