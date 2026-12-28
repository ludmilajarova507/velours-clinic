"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold/25 bg-surface px-4 py-2 text-xs uppercase tracking-[0.14em] text-ink/85 transition-colors hover:border-gold hover:text-gold-light disabled:opacity-50"
    >
      <LogOut className="h-3.5 w-3.5" />
      {loading ? "Выход..." : "Выйти"}
    </button>
  );
}
