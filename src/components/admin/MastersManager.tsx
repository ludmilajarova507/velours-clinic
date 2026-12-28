"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn } from "@/lib/utils";

interface PortfolioItem {
  id: string;
  title: string;
  caption: string | null;
  imageUrl: string;
  serviceTag: string | null;
  sessions: string | null;
  sortOrder: number;
}

interface MasterRow {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  grade: string;
  experienceYears: number;
  bio: string;
  approach: string;
  specializations: string[];
  photoUrl: string;
  telegramChatId: string | null;
  sortOrder: number;
  isActive: boolean;
  accountEmail: string;
  serviceIds: string[];
  portfolio: PortfolioItem[];
  bookingsCount: number;
  reviewsCount: number;
}

interface ServiceOption {
  id: string;
  name: string;
}

const EMPTY_FORM = {
  name: "",
  shortName: "",
  slug: "",
  grade: "Врач-дерматокосметолог",
  experienceYears: 5,
  bio: "",
  approach: "",
  specializationsText: "",
  photoUrl: "/images/master-elena.svg",
  telegramChatId: "",
  sortOrder: 0,
  isActive: true,
  serviceIds: [] as string[],
  accountEmail: "",
  accountPassword: "",
};

export function MastersManager() {
  const [masters, setMasters] = useState<MasterRow[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [portfolioMaster, setPortfolioMaster] = useState<MasterRow | null>(null);
  const [newPortTitle, setNewPortTitle] = useState("");
  const [newPortUrl, setNewPortUrl] = useState("/images/portfolio-glow.svg");
  const [newPortTag, setNewPortTag] = useState("");
  const [newPortCaption, setNewPortCaption] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/masters", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          masters: MasterRow[];
          services: ServiceOption[];
        };
        setMasters(data.masters);
        setServices(data.services);
        if (portfolioMaster) {
          const updated = data.masters.find((m) => m.id === portfolioMaster.id) ?? null;
          setPortfolioMaster(updated);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [portfolioMaster]);

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: masters.length });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (m: MasterRow) => {
    setEditingId(m.id);
    setForm({
      name: m.name,
      shortName: m.shortName,
      slug: m.slug,
      grade: m.grade,
      experienceYears: m.experienceYears,
      bio: m.bio,
      approach: m.approach,
      specializationsText: m.specializations.join(", "),
      photoUrl: m.photoUrl,
      telegramChatId: m.telegramChatId ?? "",
      sortOrder: m.sortOrder,
      isActive: m.isActive,
      serviceIds: m.serviceIds,
      accountEmail: m.accountEmail,
      accountPassword: "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = {
      name: form.name,
      shortName: form.shortName,
      slug: form.slug,
      grade: form.grade,
      experienceYears: Number(form.experienceYears),
      bio: form.bio,
      approach: form.approach,
      specializations: form.specializationsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      photoUrl: form.photoUrl,
      telegramChatId: form.telegramChatId.trim() || null,
      sortOrder: Number(form.sortOrder),
      isActive: form.isActive,
      serviceIds: form.serviceIds,
      accountEmail: form.accountEmail.trim(),
      accountPassword: form.accountPassword.trim(),
    };

    try {
      const url = editingId ? `/api/admin/masters/${editingId}` : "/api/admin/masters";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Ошибка сохранения");
        return;
      }
      setModalOpen(false);
      setFeedback(editingId ? "Профиль врача обновлён" : "Специалист добавлен");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MasterRow) => {
    if (!confirm(`Удалить или скрыть специалиста ${m.name}?`)) return;
    const res = await fetch(`/api/admin/masters/${m.id}`, { method: "DELETE" });
    const data = (await res.json()) as { message?: string };
    setFeedback(data.message ?? "Специалист удалён");
    await loadData();
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioMaster) return;
    const res = await fetch(`/api/admin/masters/${portfolioMaster.id}/portfolio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newPortTitle,
        imageUrl: newPortUrl,
        serviceTag: newPortTag || undefined,
        caption: newPortCaption || undefined,
      }),
    });
    if (res.ok) {
      setNewPortTitle("");
      setNewPortTag("");
      setNewPortCaption("");
      await loadData();
    }
  };

  const handleMovePortfolio = async (idx: number, dir: -1 | 1) => {
    if (!portfolioMaster) return;
    const arr = [...portfolioMaster.portfolio];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    await fetch(`/api/admin/masters/${portfolioMaster.id}/portfolio`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: arr.map((i) => i.id) }),
    });
    await loadData();
  };

  const handleRemovePortfolio = async (itemId: string) => {
    if (!portfolioMaster) return;
    await fetch(
      `/api/admin/masters/${portfolioMaster.id}/portfolio?itemId=${itemId}`,
      { method: "DELETE" }
    );
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Команда клиники
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Специалисты (CRUD)</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
        >
          <Plus className="h-4 w-4" />
          Добавить врача
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-xs text-gold-light">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Загрузка...</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {masters.map((m) => (
            <MetallicCard key={m.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-2xl text-ink">{m.name}</h2>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                        m.isActive
                          ? "border-ok/40 bg-ok/10 text-ok"
                          : "border-white/15 bg-white/5 text-muted"
                      )}
                    >
                      {m.isActive ? "Активен" : "Скрыт"}
                    </span>
                  </div>
                  <p className="text-xs text-muted">{m.grade}</p>
                  <p className="mt-1 font-mono text-[11px] text-subtle">
                    /{m.slug} · Стаж {m.experienceYears} л. · Порядок {m.sortOrder}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    title="Портфолио"
                    onClick={() => setPortfolioMaster(m)}
                    className="cursor-pointer rounded-lg border border-gold/25 bg-gold/10 p-2 text-gold-light hover:bg-gold/20"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Редактировать"
                    onClick={() => openEdit(m)}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 p-2 text-ink hover:border-gold/40"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Удалить / скрыть"
                    onClick={() => void handleDelete(m)}
                    className="cursor-pointer rounded-lg border border-danger/30 bg-danger/10 p-2 text-[#f0b4b4] hover:bg-danger/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gold/12 pt-3 font-mono text-[10px] text-muted">
                <span>ЛК: {m.accountEmail || "не привязан"}</span>
                <span>TG ID: {m.telegramChatId || "не привязан"}</span>
                <span>Услуг: {m.serviceIds.length}</span>
                <span>
                  Кейсов: {m.portfolio.length} · Записей: {m.bookingsCount}
                </span>
              </div>
            </MetallicCard>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-void/85 p-4 backdrop-blur-md">
          <MetallicCard className="my-8 w-full max-w-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">
                {editingId ? "Редактировать врача" : "Новый специалист"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer text-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-5 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Полное имя"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  required
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  placeholder="Кратко (Е. Воронцова)"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="slug (latin-with-dash)"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
                <input
                  required
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value })}
                  placeholder="Должность / грейд"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  type="number"
                  required
                  min={0}
                  value={form.experienceYears}
                  onChange={(e) =>
                    setForm({ ...form, experienceYears: Number(e.target.value) })
                  }
                  placeholder="Стаж (лет)"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                  placeholder="Порядок сортировки"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={form.photoUrl}
                  onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                  placeholder="URL фото"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  value={form.telegramChatId}
                  onChange={(e) => setForm({ ...form, telegramChatId: e.target.value })}
                  placeholder="Telegram Chat ID (опционально)"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
              </div>

              <input
                value={form.specializationsText}
                onChange={(e) =>
                  setForm({ ...form, specializationsText: e.target.value })
                }
                placeholder="Теги специализаций через запятую"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <textarea
                rows={2}
                required
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Описание врача"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <textarea
                rows={2}
                required
                value={form.approach}
                onChange={(e) => setForm({ ...form, approach: e.target.value })}
                placeholder="Подход к работе"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />

              <div className="grid gap-3 rounded-xl border border-gold/14 bg-white/[0.02] p-3 sm:grid-cols-2">
                <input
                  type="email"
                  value={form.accountEmail}
                  onChange={(e) => setForm({ ...form, accountEmail: e.target.value })}
                  placeholder="Email для входа в /master"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  type="password"
                  value={form.accountPassword}
                  onChange={(e) => setForm({ ...form, accountPassword: e.target.value })}
                  placeholder={editingId ? "Новый пароль (необязательно)" : "Пароль ЛК (мин 6)"}
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
              </div>

              <div>
                <p className="mb-1.5 font-mono text-[10px] uppercase text-gold">
                  Выполняемые услуги
                </p>
                <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-gold/14 p-2">
                  {services.map((s) => {
                    const checked = form.serviceIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            serviceIds: checked
                              ? form.serviceIds.filter((id) => id !== s.id)
                              : [...form.serviceIds, s.id],
                          })
                        }
                        className={cn(
                          "cursor-pointer rounded-full border px-2.5 py-1 text-[11px]",
                          checked
                            ? "border-gold bg-gold/18 text-gold-light"
                            : "border-white/12 text-muted"
                        )}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-[#d8b98a]"
                />
                Показывать на сайте и разрешать запись
              </label>

              {formError && <p className="text-[#f0b4b4]">{formError}</p>}

              <button
                type="submit"
                disabled={saving}
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void disabled:opacity-50"
              >
                {saving ? "Сохранение..." : "Сохранить"}
              </button>
            </form>
          </MetallicCard>
        </div>
      )}

      {/* Portfolio Modal */}
      {portfolioMaster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-void/85 p-4 backdrop-blur-md">
          <MetallicCard className="my-8 w-full max-w-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">
                Портфолио — {portfolioMaster.name}
              </h2>
              <button
                type="button"
                onClick={() => setPortfolioMaster(null)}
                className="cursor-pointer text-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {portfolioMaster.portfolio.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gold/14 bg-white/[0.02] p-3 text-xs"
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
                      onClick={() => void handleMovePortfolio(idx, -1)}
                      className="cursor-pointer rounded border border-white/15 p-1 text-ink disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === portfolioMaster.portfolio.length - 1}
                      onClick={() => void handleMovePortfolio(idx, 1)}
                      className="cursor-pointer rounded border border-white/15 p-1 text-ink disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemovePortfolio(item.id)}
                      className="cursor-pointer rounded border border-danger/35 p-1 text-[#f0b4b4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddPortfolio}
              className="mt-5 space-y-2.5 border-t border-gold/14 pt-4 text-xs"
            >
              <p className="font-mono text-[10px] uppercase text-gold">Добавить кейс</p>
              <input
                required
                value={newPortTitle}
                onChange={(e) => setNewPortTitle(e.target.value)}
                placeholder="Заголовок кейса"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  required
                  value={newPortUrl}
                  onChange={(e) => setNewPortUrl(e.target.value)}
                  placeholder="URL изображения"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
                <input
                  value={newPortTag}
                  onChange={(e) => setNewPortTag(e.target.value)}
                  placeholder="Тег процедуры"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
              </div>
              <input
                value={newPortCaption}
                onChange={(e) => setNewPortCaption(e.target.value)}
                placeholder="Описание (опционально)"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-gold py-2 text-xs font-semibold uppercase tracking-[0.14em] text-void"
              >
                Добавить фото
              </button>
            </form>
          </MetallicCard>
        </div>
      )}
    </div>
  );
}
