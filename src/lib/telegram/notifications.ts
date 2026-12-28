import { Bot, InlineKeyboard } from "grammy";
import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CLINIC_INFO } from "@/lib/mock-data";

export function formatMoscowDateTime(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: process.env.CLINIC_TIMEZONE || "Europe/Moscow",
  }).format(date);
}

function getApi(): Bot["api"] | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  return new Bot(token).api;
}

export async function sendOnce(
  bookingId: string,
  type: NotificationType,
  sender: () => Promise<boolean>
): Promise<boolean> {
  const existing = await prisma.notificationLog.findUnique({
    where: { bookingId_type: { bookingId, type } },
  });
  if (existing) return false;

  const sent = await sender();
  if (!sent) return false;

  await prisma.notificationLog.create({
    data: { bookingId, type, channel: "TELEGRAM" },
  });
  return true;
}

export async function notifyBookingCreated(bookingId: string): Promise<void> {
  const api = getApi();
  if (!api) return;

  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { master: true, service: true, client: true },
  });
  if (!b) return;

  const dt = formatMoscowDateTime(b.startsAt);

  if (b.client.telegramChatId) {
    await sendOnce(b.id, NotificationType.CREATED, async () => {
      await api.sendMessage(
        b.client.telegramChatId!,
        `✨ <b>Запись подтверждена — VELOURS Clinic</b>\n\n` +
          `Процедура: ${b.service.name}\n` +
          `Специалист: ${b.master.name}\n` +
          `Дата и время: <b>${dt}</b>\n` +
          `Адрес: ${CLINIC_INFO.address}`,
        { parse_mode: "HTML" }
      );
      return true;
    });
  }

  if (b.master.telegramChatId) {
    await sendOnce(b.id, NotificationType.MASTER_NEW, async () => {
      await api.sendMessage(
        b.master.telegramChatId!,
        `📅 <b>Новая запись к вам</b>\n\n` +
          `Клиент: ${b.client.name} (+${b.client.phone})\n` +
          `Процедура: ${b.service.name}\n` +
          `Время: <b>${dt}</b>`,
        { parse_mode: "HTML" }
      );
      return true;
    });
  }
}

export async function notifyBookingRescheduled(bookingId: string): Promise<void> {
  const api = getApi();
  if (!api) return;

  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { master: true, service: true, client: true },
  });
  if (!b) return;

  const dt = formatMoscowDateTime(b.startsAt);

  if (b.client.telegramChatId) {
    await api.sendMessage(
      b.client.telegramChatId,
      `🗓 <b>Ваша запись перенесена</b>\n\n` +
        `Процедура: ${b.service.name}\n` +
        `Специалист: ${b.master.name}\n` +
        `Новое время: <b>${dt}</b>`,
      { parse_mode: "HTML" }
    );
  }

  if (b.master.telegramChatId) {
    await api.sendMessage(
      b.master.telegramChatId,
      `🔄 <b>Запись перенесена</b>\n\n` +
        `Клиент: ${b.client.name}\n` +
        `Процедура: ${b.service.name}\n` +
        `Новое время: <b>${dt}</b>`,
      { parse_mode: "HTML" }
    );
  }
}

export async function notifyBookingCancelled(bookingId: string): Promise<void> {
  const api = getApi();
  if (!api) return;

  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { master: true, service: true, client: true },
  });
  if (!b) return;

  const dt = formatMoscowDateTime(b.startsAt);

  if (b.client.telegramChatId) {
    await sendOnce(b.id, NotificationType.CANCELLED, async () => {
      await api.sendMessage(
        b.client.telegramChatId!,
        `❌ <b>Запись отменена</b>\n\n` +
          `Процедура: ${b.service.name}\n` +
          `Время: ${dt}\n` +
          `Будем рады видеть вас в другой день!`,
        { parse_mode: "HTML" }
      );
      return true;
    });
  }

  if (b.master.telegramChatId) {
    await sendOnce(b.id, NotificationType.MASTER_CANCELLED, async () => {
      await api.sendMessage(
        b.master.telegramChatId!,
        `⚠️ <b>Отмена записи</b>\n\n` +
          `Клиент: ${b.client.name}\n` +
          `Процедура: ${b.service.name}\n` +
          `Время: ${dt}`,
        { parse_mode: "HTML" }
      );
      return true;
    });
  }
}

export async function sendReminder24h(bookingId: string): Promise<boolean> {
  const api = getApi();
  if (!api) return false;

  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { master: true, service: true, client: true },
  });
  if (!b || !b.client.telegramChatId) return false;

  const kb = new InlineKeyboard()
    .text("✅ Подтвердить", `cb:confirm:${b.id}`)
    .row()
    .text("🗓 Перенести", `cb:reschedule:${b.id}`)
    .text("❌ Отменить", `cb:cancel:${b.id}`);

  return sendOnce(b.id, NotificationType.REMINDER_24H, async () => {
    await api.sendMessage(
      b.client.telegramChatId!,
      `⏰ <b>Напоминание о визите завтра</b>\n\n` +
        `Процедура: ${b.service.name}\n` +
        `Специалист: ${b.master.name}\n` +
        `Время: <b>${formatMoscowDateTime(b.startsAt)}</b>\n` +
        `Адрес: ${CLINIC_INFO.address}`,
      { parse_mode: "HTML", reply_markup: kb }
    );
    return true;
  });
}

export async function sendReminder1h(bookingId: string): Promise<boolean> {
  const api = getApi();
  if (!api) return false;

  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { master: true, service: true, client: true },
  });
  if (!b || !b.client.telegramChatId) return false;

  return sendOnce(b.id, NotificationType.REMINDER_1H, async () => {
    await api.sendMessage(
      b.client.telegramChatId!,
      `🔔 <b>Ждём вас через 1 час!</b>\n\n` +
        `Процедура: ${b.service.name}\n` +
        `Специалист: ${b.master.name}\n` +
        `Время: <b>${formatMoscowDateTime(b.startsAt)}</b>\n` +
        `Адрес: ${CLINIC_INFO.address}`,
      { parse_mode: "HTML" }
    );
    return true;
  });
}

export async function sendReviewRequest(bookingId: string): Promise<boolean> {
  const api = getApi();
  if (!api) return false;

  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { master: true, service: true, client: true, review: true },
  });
  if (!b || !b.client.telegramChatId || b.review) return false;

  const kb = new InlineKeyboard()
    .text("1 ⭐", `cb:rate:${b.id}:1`)
    .text("2 ⭐", `cb:rate:${b.id}:2`)
    .text("3 ⭐", `cb:rate:${b.id}:3`)
    .text("4 ⭐", `cb:rate:${b.id}:4`)
    .text("5 ⭐", `cb:rate:${b.id}:5`);

  return sendOnce(b.id, NotificationType.REVIEW_REQUEST, async () => {
    await api.sendMessage(
      b.client.telegramChatId!,
      `💛 <b>Спасибо за визит в VELOURS Clinic!</b>\n\n` +
        `Как прошёл ваш приём у специалиста <b>${b.master.name}</b> (${b.service.name})?\n` +
        `Пожалуйста, оцените визит от 1 до 5:`,
      { parse_mode: "HTML", reply_markup: kb }
    );
    return true;
  });
}
