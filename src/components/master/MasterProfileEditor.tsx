"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";

interface PortfolioItem {
  id: string;
  title: string;
  caption: string | null;
  imageUrl: string;
  serviceTag: string | null;
}

interface ProfileData {
  slug: string;
  name: string;
  grade: string;
  bio: string;
  approach: string;
  specializations: string[];
  photoUrl: string;
  portfolio: PortfolioItem[];
}

export function MasterProfileEditor() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [bio, setBio] = useState("");
  const [approach, setApproach] = useState("");
  const [specText, setSpecText] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("/images/portfolio-glow.jpg");
  const [newTag, setNewTag] = useState("");
  const [newCaption, setNewCaption] = useState("");

  const loadProfile = useCallback(async () => {
    const res = await fetch("/api/master/profile", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { profile: ProfileData };
      setProfile(d.profile);
      setBio(d.profile.bio);
      setApproach(d.profile.approach);
      setSpecText(d.profile.specializations.join(", "));
      setPhotoUrl(d.profile.photoUrl);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const res = await fetch("/api/master/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bio,
        approach,
        photoUrl,
        specializations: specText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      setSavedMsg("Изменения сохранены и уже видны на сайте.");
      await loadProfile();
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/master/portfolio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        imageUrl: newUrl,
        serviceTag: newTag || undefined,
        caption: newCaption || undefined,
      }),
    });
    if (res.ok) {
      setNewTitle("");
      setNewTag("");
      setNewCaption("");
      await loadProfile();
    }
  };

  const moveItem = async (idx: number, dir: -1 | 1) => {
    if (!profile) return;
    const arr = [...profile.portfolio];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    await fetch("/api/master/portfolio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: arr.map((i) => i.id) }),
    });
    await loadProfile();
  };

  const removeItem = async (id: string) => {
    await fetch(`/api/master/portfolio?itemId=${id}`, { method: "DELETE" });
    await loadProfile();
  };

  if (!profile) return <p className="text-sm text-muted">Загрузка профиля...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Публичная витрина
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">
            Профиль и портфолио
          </h1>
        </div>
        <Link
          href={`/masters/${profile.slug}`}
          className="inline-flex items-center gap-2 rounded-full border border-gold/30 px-4 py-2 text-xs uppercase tracking-[0.14em] text-gold-light hover:bg-gold/10"
        >
          Открыть страницу
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <MetallicCard className="p-6">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">
              URL фото профиля
            </label>
            <input
              required
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">
              О себе
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">
              Подход к работе
            </label>
            <textarea
              rows={2}
              required
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">
              Теги специализаций (через запятую)
            </label>
            <input
              value={specText}
              onChange={(e) => setSpecText(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
          </div>
          {savedMsg && <p className="text-ok">{savedMsg}</p>}
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
          >
            <Save className="h-3.5 w-3.5" />
            Сохранить профиль
          </button>
        </form>
      </MetallicCard>

      <MetallicCard className="p-6">
        <h2 className="font-display text-2xl text-ink">
          Портфолио (для слайдера на /masters/{profile.slug})
        </h2>
        <div className="mt-4 space-y-2.5">
          {profile.portfolio.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-gold/12 bg-white/[0.02] p-3 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{item.title}</p>
                <p className="truncate font-mono text-[10px] text-gold">
                  {item.serviceTag ?? item.imageUrl}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void moveItem(idx, -1)}
                  className="cursor-pointer rounded border border-white/15 p-1.5 text-ink disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === profile.portfolio.length - 1}
                  onClick={() => void moveItem(idx, 1)}
                  className="cursor-pointer rounded border border-white/15 p-1.5 text-ink disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void removeItem(item.id)}
                  className="cursor-pointer rounded border border-danger/35 p-1.5 text-[#f0b4b4]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={addItem}
          className="mt-5 space-y-3 border-t border-gold/12 pt-4 text-xs"
        >
          <p className="font-mono text-[10px] uppercase text-gold">Добавить работу</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Название кейса"
              className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            <input
              required
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="URL изображения"
              className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            <input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Тег процедуры"
              className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
            <input
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              placeholder="Подпись / результат"
              className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
            />
          </div>
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold/35 bg-gold/14 px-5 py-2 text-xs uppercase tracking-[0.14em] text-gold-light hover:bg-gold hover:text-void"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить в портфолио
          </button>
        </form>
      </MetallicCard>
    </div>
  );
}
