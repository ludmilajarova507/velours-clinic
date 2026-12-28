"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Send,
  Star,
  UserRound,
} from "lucide-react";
import {
  CLINIC_INFO,
  MASTERS,
  SERVICE_CATEGORIES,
  SERVICES,
  type ServiceCategorySlug,
} from "@/lib/mock-data";
import { MetallicCard } from "@/components/ui/MetallicCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { buildUpcomingDates, cn, formatDuration, formatPhone, formatPrice } from "@/lib/utils";

const clientSchema = z.object({
  name: z.string().trim().min(2, "Укажите ваше имя (минимум 2 символа)"),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 11, "Введите корректный номер телефона"),
  comment: z.string().max(400).optional(),
  agree: z.literal(true, {
    errorMap: () => ({ message: "Необходимо согласие на обработку данных" }),
  }),
});

const STEPS = [
  { id: 1, title: "Услуга" },
  { id: 2, title: "Врач" },
  { id: 3, title: "Дата и время" },
  { id: 4, title: "Контакты" },
  { id: 5, title: "Готово" },
];

const MOCK_SLOTS_BY_DAY = [
  ["10:00", "11:30", "13:00", "15:00", "16:30", "18:00", "19:30"],
  ["10:30", "12:00", "14:00", "15:30", "17:00", "18:30"],
  ["11:00", "12:30", "14:30", "16:00", "17:30", "19:00"],
];

function createDemoToken(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 12; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function BookingWizard() {
  const searchParams = useSearchParams();
  const initialServiceSlug = searchParams.get("service") ?? "";
  const initialMasterSlug = searchParams.get("master") ?? "";
  const initialDate = searchParams.get("date") ?? "";
  const initialTime = searchParams.get("time") ?? "";

  const upcomingDates = useMemo(() => buildUpcomingDates(14), []);

  const [step, setStep] = useState<number>(() => {
    if (initialServiceSlug && initialMasterSlug && initialDate && initialTime) return 4;
    if (initialServiceSlug && initialMasterSlug) return 3;
    if (initialServiceSlug) return 2;
    return 1;
  });

  const [categoryFilter, setCategoryFilter] = useState<"all" | ServiceCategorySlug>("all");
  const [selectedServiceSlug, setSelectedServiceSlug] = useState<string>(
    SERVICES.some((s) => s.slug === initialServiceSlug) ? initialServiceSlug : ""
  );
  const [selectedMasterSlug, setSelectedMasterSlug] = useState<string>(
    MASTERS.some((m) => m.slug === initialMasterSlug) ? initialMasterSlug : ""
  );
  const [selectedDateIso, setSelectedDateIso] = useState<string>(
    upcomingDates.some((d) => d.iso === initialDate)
      ? initialDate
      : upcomingDates[0]?.iso ?? ""
  );
  const [selectedTime, setSelectedTime] = useState<string>(initialTime);

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("+7 ");
  const [clientComment, setClientComment] = useState("");
  const [agree, setAgree] = useState(true);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [bookingToken, setBookingToken] = useState<string>("");

  const selectedService = SERVICES.find((s) => s.slug === selectedServiceSlug);
  const selectedMaster = MASTERS.find((m) => m.slug === selectedMasterSlug);
  const selectedDateInfo = upcomingDates.find((d) => d.iso === selectedDateIso);

  const visibleServices = useMemo(
    () =>
      categoryFilter === "all"
        ? SERVICES
        : SERVICES.filter((s) => s.categorySlug === categoryFilter),
    [categoryFilter]
  );

  const availableMasters = useMemo(() => {
    if (!selectedService) return MASTERS;
    return MASTERS.filter((m) => selectedService.masterSlugs.includes(m.slug));
  }, [selectedService]);

  const availableSlots = useMemo(() => {
    const idx = upcomingDates.findIndex((d) => d.iso === selectedDateIso);
    const seedIdx = Math.max(idx, 0) % MOCK_SLOTS_BY_DAY.length;
    return MOCK_SLOTS_BY_DAY[seedIdx];
  }, [selectedDateIso, upcomingDates]);

  const handleSelectService = (slug: string) => {
    setSelectedServiceSlug(slug);
    const srv = SERVICES.find((s) => s.slug === slug);
    if (srv && selectedMasterSlug && !srv.masterSlugs.includes(selectedMasterSlug)) {
      setSelectedMasterSlug("");
    }
    setStep(2);
  };

  const handleSelectMaster = (slug: string) => {
    setSelectedMasterSlug(slug);
    setStep(3);
  };

  const handleSelectTime = (slot: string) => {
    setSelectedTime(slot);
    setStep(4);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = clientSchema.safeParse({
      name: clientName,
      phone: clientPhone,
      comment: clientComment,
      agree,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "form");
        nextErrors[key] = issue.message;
      });
      setFormErrors(nextErrors);
      return;
    }

    setFormErrors({});
    setBookingToken(createDemoToken());
    setStep(5);
  };

  const telegramDeepLink = `${CLINIC_INFO.telegramUrl}?start=booking_${bookingToken}`;

  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-8">
        {/* Progress Steps */}
        <ol className="mb-8 grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const done = step > s.id;
            const current = step === s.id;
            const clickable = s.id < step && step < 5;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && setStep(s.id)}
                  className={cn(
                    "flex w-full flex-col gap-2 text-left transition-colors",
                    clickable ? "cursor-pointer" : "cursor-default"
                  )}
                >
                  <div
                    className={cn(
                      "h-1 w-full rounded-full transition-colors",
                      done || current ? "bg-gold" : "bg-white/10"
                    )}
                  />
                  <span
                    className={cn(
                      "font-mono text-[10px] uppercase tracking-[0.14em]",
                      current ? "text-gold-light" : done ? "text-gold/80" : "text-subtle"
                    )}
                  >
                    <span className="hidden sm:inline">0{s.id}. </span>
                    {s.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <MetallicCard className="p-6 sm:p-8">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="font-display text-3xl text-ink">Выберите процедуру</h2>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.12em]",
                      categoryFilter === "all"
                        ? "border-gold bg-gold text-void"
                        : "border-gold/20 text-muted hover:text-ink"
                    )}
                  >
                    Все
                  </button>
                  {SERVICE_CATEGORIES.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setCategoryFilter(c.slug)}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.12em]",
                        categoryFilter === c.slug
                          ? "border-gold bg-gold text-void"
                          : "border-gold/20 text-muted hover:text-ink"
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                <div className="mt-6 space-y-3">
                  {visibleServices.map((srv) => {
                    const active = selectedServiceSlug === srv.slug;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => handleSelectService(srv.slug)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all",
                          active
                            ? "border-gold bg-gold/10"
                            : "border-gold/14 bg-white/[0.02] hover:border-gold/40"
                        )}
                      >
                        <div>
                          <p className="font-display text-xl text-ink">{srv.name}</p>
                          <p className="mt-1 text-xs text-muted">{srv.shortDescription}</p>
                        </div>
                        <div className="shrink-0 text-right font-mono">
                          <p className="text-sm text-gold-light">
                            {srv.priceFrom ? "от " : ""}
                            {formatPrice(srv.priceRub)}
                          </p>
                          <p className="text-[11px] text-muted">
                            {formatDuration(srv.durationMinutes)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-3xl text-ink">Выберите специалиста</h2>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-gold-light"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Назад
                  </button>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {availableMasters.map((m) => {
                    const active = selectedMasterSlug === m.slug;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMaster(m.slug)}
                        className={cn(
                          "flex cursor-pointer items-center gap-4 rounded-xl border p-4 text-left transition-all",
                          active
                            ? "border-gold bg-gold/10"
                            : "border-gold/14 bg-white/[0.02] hover:border-gold/40"
                        )}
                      >
                        <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-elevated">
                          <Image
                            src={m.photoUrl}
                            alt={m.name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-xl text-ink">{m.name}</p>
                          <p className="truncate text-xs text-muted">{m.grade}</p>
                          <div className="mt-2 flex items-center gap-3 font-mono text-[11px]">
                            <span className="inline-flex items-center gap-1 text-gold-light">
                              <Star className="h-3 w-3 fill-gold text-gold" />
                              {m.rating.toFixed(2)}
                            </span>
                            <span className="text-muted">Стаж {m.experienceYears} лет</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-3xl text-ink">Выберите дату и время</h2>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-gold-light"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Назад
                  </button>
                </div>

                <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
                  {upcomingDates.map((d) => {
                    const active = d.iso === selectedDateIso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => {
                          setSelectedDateIso(d.iso);
                          setSelectedTime("");
                        }}
                        className={cn(
                          "flex min-w-[74px] shrink-0 cursor-pointer flex-col items-center rounded-xl border px-3 py-3 font-mono transition-colors",
                          active
                            ? "border-gold bg-gold text-void"
                            : "border-gold/18 bg-white/[0.02] text-ink hover:border-gold/45"
                        )}
                      >
                        <span className="text-[10px] uppercase">{d.dayShort}</span>
                        <span className="mt-0.5 text-lg font-medium">{d.dayNum}</span>
                        <span className="text-[10px] opacity-80">{d.monthShort}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                  Свободные окна — {selectedDateInfo?.label}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {availableSlots.map((slot) => {
                    const active = selectedTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => handleSelectTime(slot)}
                        className={cn(
                          "cursor-pointer rounded-full border py-2.5 font-mono text-sm transition-all",
                          active
                            ? "border-gold bg-gold text-void"
                            : "border-gold/25 bg-surface text-ink hover:border-gold hover:bg-gold/12"
                        )}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-5 text-[11px] text-subtle">
                  * Демо-расписание витрины. На Шаге 3 слоты будут рассчитываться движком из
                  PostgreSQL (Neon) с защитой от двойного бронирования.
                </p>
              </motion.div>
            )}

            {step === 4 && (
              <motion.form
                key="step-4"
                onSubmit={handleSubmit}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-3xl text-ink">Ваши данные</h2>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-gold-light"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Назад
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.16em] text-gold"
                    >
                      Имя *
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Анна"
                      className="w-full rounded-xl border border-gold/22 bg-void/70 px-4 py-3 text-sm text-ink placeholder:text-subtle focus:border-gold focus:outline-none"
                    />
                    {formErrors.name && (
                      <p className="mt-1.5 text-xs text-danger">{formErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.16em] text-gold"
                    >
                      Телефон *
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(formatPhone(e.target.value))}
                      placeholder="+7 (999) 000-00-00"
                      className="w-full rounded-xl border border-gold/22 bg-void/70 px-4 py-3 font-mono text-sm text-ink placeholder:text-subtle focus:border-gold focus:outline-none"
                    />
                    {formErrors.phone && (
                      <p className="mt-1.5 text-xs text-danger">{formErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-comment"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.16em] text-gold"
                  >
                    Пожелания / комментарий
                  </label>
                  <textarea
                    id="booking-comment"
                    rows={3}
                    value={clientComment}
                    onChange={(e) => setClientComment(e.target.value)}
                    placeholder="Например: первый визит, чувствительная кожа..."
                    className="w-full rounded-xl border border-gold/22 bg-void/70 px-4 py-3 text-sm text-ink placeholder:text-subtle focus:border-gold focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-3 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#d8b98a]"
                  />
                  <span>
                    Я соглашаюсь на обработку персональных данных для подтверждения и
                    сопровождения записи.
                  </span>
                </label>
                {formErrors.agree && (
                  <p className="text-xs text-danger">{formErrors.agree}</p>
                )}

                <MagneticButton type="submit" size="lg" className="w-full sm:w-auto">
                  Подтвердить запись
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </motion.form>
            )}

            {step === 5 && (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="py-4 text-center sm:py-8"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-ok/40 bg-ok/12 text-ok">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.22em] text-gold">
                  Заявка сформирована · #{bookingToken.slice(0, 6).toUpperCase()}
                </p>
                <h2 className="mt-2 font-display text-4xl text-ink">
                  Ждём вас в VELOURS Clinic
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm text-muted">
                  {clientName}, мы зарезервировали для вас{" "}
                  <span className="text-ink">{selectedDateInfo?.label}</span> в{" "}
                  <span className="font-mono text-gold-light">{selectedTime}</span>.
                </p>

                <div className="mx-auto mt-8 max-w-md rounded-2xl border border-gold/25 bg-gold/[0.06] p-5">
                  <p className="text-xs text-ink/90">
                    Привяжите запись к Telegram, чтобы получать напоминания за 24 ч и 1 ч, а
                    также переносить визит в один клик.
                  </p>
                  <MagneticButton
                    href={telegramDeepLink}
                    external
                    size="md"
                    className="mt-4 w-full"
                  >
                    <Send className="h-4 w-4" />
                    Получать напоминания в Telegram
                  </MagneticButton>
                </div>

                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/"
                    className="rounded-full border border-white/14 px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-ink/85 hover:border-gold/45"
                  >
                    На главную
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setSelectedTime("");
                    }}
                    className="cursor-pointer rounded-full border border-gold/25 px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-gold-light hover:bg-gold/10"
                  >
                    Новая запись
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </MetallicCard>
      </div>

      {/* Summary sidebar */}
      <aside className="lg:sticky lg:top-28 lg:col-span-4">
        <MetallicCard className="p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
            Ваш визит
          </p>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Check
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  selectedService ? "text-gold" : "text-white/20"
                )}
              />
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Процедура</p>
                <p className="mt-0.5 text-ink">
                  {selectedService ? selectedService.name : "Не выбрана"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <UserRound
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  selectedMaster ? "text-gold" : "text-white/20"
                )}
              />
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted">
                  Специалист
                </p>
                <p className="mt-0.5 text-ink">
                  {selectedMaster ? selectedMaster.name : "Не выбран"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  selectedTime ? "text-gold" : "text-white/20"
                )}
              />
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted">
                  Дата и время
                </p>
                <p className="mt-0.5 text-ink">
                  {selectedTime && selectedDateInfo
                    ? `${selectedDateInfo.label}, ${selectedTime}`
                    : "Не выбрано"}
                </p>
              </div>
            </div>

            {selectedService && (
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-muted">
                    Длительность
                  </p>
                  <p className="mt-0.5 font-mono text-ink">
                    {formatDuration(selectedService.durationMinutes)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-gold/14 pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-[0.14em] text-muted">Итого</span>
              <span className="font-mono text-xl text-gold-light">
                {selectedService
                  ? `${selectedService.priceFrom ? "от " : ""}${formatPrice(selectedService.priceRub)}`
                  : "—"}
              </span>
            </div>
            <p className="mt-3 text-[11px] text-subtle">
              Оплата производится в клинике после визита. Бесплатная отмена или перенос за 12
              часов.
            </p>
          </div>
        </MetallicCard>
      </aside>
    </div>
  );
}
