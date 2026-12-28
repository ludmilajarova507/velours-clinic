"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { cn, formatDuration, formatPrice } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface MasterOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface ServiceRow {
  id: string;
  categoryId: string;
  categoryName: string;
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number;
  priceRub: number;
  priceFrom: boolean;
  tag: string | null;
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  masterIds: string[];
  bookingsCount: number;
}

const EMPTY_FORM = {
  categoryId: "",
  slug: "",
  name: "",
  shortDescription: "",
  fullDescription: "",
  durationMinutes: 45,
  priceRub: 15000,
  priceFrom: false,
  tag: "",
  isPopular: false,
  isActive: true,
  sortOrder: 0,
  masterIds: [] as string[],
};

export function ServicesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [masters, setMasters] = useState<MasterOption[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [filterCat, setFilterCat] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/services", { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as {
          categories: Category[];
          masters: MasterOption[];
          services: ServiceRow[];
        };
        setCategories(d.categories);
        setMasters(d.masters);
        setServices(d.services);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? "",
      sortOrder: services.length,
      masterIds: masters.map((m) => m.id),
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (s: ServiceRow) => {
    setEditingId(s.id);
    setForm({
      categoryId: s.categoryId,
      slug: s.slug,
      name: s.name,
      shortDescription: s.shortDescription,
      fullDescription: s.fullDescription,
      durationMinutes: s.durationMinutes,
      priceRub: s.priceRub,
      priceFrom: s.priceFrom,
      tag: s.tag ?? "",
      isPopular: s.isPopular,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
      masterIds: s.masterIds,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const url = editingId ? `/api/admin/services/${editingId}` : "/api/admin/services";
    const res = await fetch(url, {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        tag: form.tag.trim() || null,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Ошибка сохранения");
      return;
    }
    setModalOpen(false);
    setFeedback(editingId ? "Услуга обновлена" : "Услуга создана");
    await loadData();
  };

  const handleDelete = async (s: ServiceRow) => {
    if (!confirm(`Удалить или скрыть услугу «${s.name}»?`)) return;
    const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    const d = (await res.json()) as { message?: string };
    setFeedback(d.message ?? "Услуга удалена");
    await loadData();
  };

  const visible = filterCat
    ? services.filter((s) => s.categoryId === filterCat)
    : services;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-gold">
            Прайс-лист клиники
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Услуги (CRUD)</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#d8b98a] to-[#efe0c6] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
        >
          <Plus className="h-4 w-4" />
          Добавить услугу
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

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterCat("")}
          className={cn(
            "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs",
            !filterCat ? "border-gold bg-gold text-void" : "border-gold/20 text-muted"
          )}
        >
          Все
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilterCat(c.id)}
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs",
              filterCat === c.id
                ? "border-gold bg-gold text-void"
                : "border-gold/20 text-muted"
            )}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted">Загрузка...</p>
      ) : (
        <MetallicCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-gold/14 bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.14em] text-gold">
                <tr>
                  <th className="px-4 py-3">Услуга</th>
                  <th className="px-4 py-3">Категория</th>
                  <th className="px-4 py-3">Время</th>
                  <th className="px-4 py-3">Цена</th>
                  <th className="px-4 py-3">Врачи</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {visible.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{s.name}</p>
                      <p className="font-mono text-[10px] text-subtle">/{s.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-muted">{s.categoryName}</td>
                    <td className="px-4 py-3 font-mono">{formatDuration(s.durationMinutes)}</td>
                    <td className="px-4 py-3 font-mono text-gold-light">
                      {s.priceFrom ? "от " : ""}
                      {formatPrice(s.priceRub)}
                    </td>
                    <td className="px-4 py-3 font-mono text-muted">{s.masterIds.length}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                          s.isActive
                            ? "border-ok/40 bg-ok/10 text-ok"
                            : "border-white/15 bg-white/5 text-muted"
                        )}
                      >
                        {s.isActive ? "Активна" : "Скрыта"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="cursor-pointer rounded-lg border border-white/15 p-1.5 text-ink hover:border-gold/40"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(s)}
                          className="cursor-pointer rounded-lg border border-danger/35 p-1.5 text-[#f0b4b4]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </MetallicCard>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-void/85 p-4 backdrop-blur-md">
          <MetallicCard className="my-8 w-full max-w-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">
                {editingId ? "Редактировать услугу" : "Новая услуга"}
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
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="slug-latin"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
              </div>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Название процедуры"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  required
                  min={15}
                  value={form.durationMinutes}
                  onChange={(e) =>
                    setForm({ ...form, durationMinutes: Number(e.target.value) })
                  }
                  placeholder="Мин"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
                <input
                  type="number"
                  required
                  min={0}
                  value={form.priceRub}
                  onChange={(e) => setForm({ ...form, priceRub: Number(e.target.value) })}
                  placeholder="Цена ₽"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 font-mono text-ink"
                />
                <input
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="Бейдж (опц.)"
                  className="rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
                />
              </div>
              <input
                required
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                placeholder="Краткое описание"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <textarea
                rows={3}
                required
                value={form.fullDescription}
                onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
                placeholder="Полное описание"
                className="w-full rounded-lg border border-gold/20 bg-void px-3 py-2 text-ink"
              />
              <div>
                <p className="mb-1.5 font-mono text-[10px] uppercase text-gold">
                  Привязанные врачи
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {masters.map((m) => {
                    const checked = form.masterIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            masterIds: checked
                              ? form.masterIds.filter((id) => id !== m.id)
                              : [...form.masterIds, m.id],
                          })
                        }
                        className={cn(
                          "cursor-pointer rounded-full border px-2.5 py-1 text-[11px]",
                          checked
                            ? "border-gold bg-gold/18 text-gold-light"
                            : "border-white/12 text-muted"
                        )}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.priceFrom}
                    onChange={(e) => setForm({ ...form, priceFrom: e.target.checked })}
                    className="accent-[#d8b98a]"
                  />
                  Цена «от»
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isPopular}
                    onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
                    className="accent-[#d8b98a]"
                  />
                  Популярная
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="accent-[#d8b98a]"
                  />
                  Активна
                </label>
              </div>
              {error && <p className="text-[#f0b4b4]">{error}</p>}
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-gold py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-void"
              >
                Сохранить
              </button>
            </form>
          </MetallicCard>
        </div>
      )}
    </div>
  );
}
