import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(rubles: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(rubles);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hours} ч` : `${hours} ч ${mins} мин`;
}

export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const normalized = digits.startsWith("8") ? `7${digits.slice(1)}` : digits;
  const local = normalized.startsWith("7") ? normalized.slice(1, 11) : normalized.slice(0, 10);
  let out = "+7";
  if (local.length > 0) out += ` (${local.slice(0, 3)}`;
  if (local.length >= 3) out += ")";
  if (local.length > 3) out += ` ${local.slice(3, 6)}`;
  if (local.length > 6) out += `-${local.slice(6, 8)}`;
  if (local.length > 8) out += `-${local.slice(8, 10)}`;
  return out;
}

export function buildUpcomingDates(days = 14): Array<{
  iso: string;
  dayShort: string;
  dayNum: string;
  monthShort: string;
  label: string;
  weekdayIndex: number;
}> {
  const formatterDay = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });
  const formatterMonth = new Intl.DateTimeFormat("ru-RU", { month: "short" });
  const formatterFull = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    weekday: "long",
  });

  const result = [];
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    result.push({
      iso: `${yyyy}-${mm}-${dd}`,
      dayShort: i === 0 ? "сег" : formatterDay.format(d).replace(".", ""),
      dayNum: dd,
      monthShort: formatterMonth.format(d).replace(".", ""),
      label: formatterFull.format(d),
      weekdayIndex: d.getDay(),
    });
  }
  return result;
}
