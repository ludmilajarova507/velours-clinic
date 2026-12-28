import { Bot, InlineKeyboard, Keyboard } from "grammy";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CLINIC_INFO } from "@/lib/mock-data";
import { cancelBooking } from "@/lib/booking/service";
import { formatMoscowDateTime } from "./notifications";

function getMiniAppUrl(path = "/tg"): string {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}${path}`;
}

export function createTelegramBot(token: string): Bot {
  const bot = new Bot(token);

  const mainKeyboard = () =>
    new Keyboard()
      .webApp("✨ Записаться", getMiniAppUrl("/tg"))
      .row()
      .text("📅 Мои записи")
      .text("📍 Контакты")
      .resized();

  bot.command("start", async (ctx) => {
    const payload = typeof ctx.match === "string" ? ctx.match.trim() : "";
    const chatId = String(ctx.chat.id);
    const username = ctx.from?.username ?? null;

    if (payload.startsWith("booking_")) {
      const linkToken = payload.replace("booking_", "").trim();
      const booking = await prisma.booking.findUnique({
        where: { linkToken },
        include: { master: true, service: true, client: true },
      });

      if (booking) {
        await prisma.client.update({
          where: { id: booking.clientId },
          data: {
            telegramChatId: chatId,
            ...(username ? { telegramUsername: username } : {}),
          },
        });

        await ctx.reply(
          `✅ <b>Запись успешно привязана!</b>\n\n` +
            `Процедура: ${booking.service.name}\n` +
            `Специалист: ${booking.master.name}\n` +
            `Время: <b>${formatMoscowDateTime(booking.startsAt)}</b>\n\n` +
            `Мы напомним о визите за 24 часа и за 1 час.`,
          { parse_mode: "HTML", reply_markup: mainKeyboard() }
        );
        return;
      }
    }

    const inline = new InlineKeyboard().webApp(
      "✨ Открыть онлайн-запись",
      getMiniAppUrl("/tg")
    );

    await ctx.reply(
      `Добро пожаловать в <b>VELOURS Clinic</b> ✨\n\n` +
        `Здесь вы можете записаться на процедуру, управлять своими визитами и получать персональные напоминания.`,
      { parse_mode: "HTML", reply_markup: inline }
    );
    await ctx.reply("Выберите действие в меню ниже:", {
      reply_markup: mainKeyboard(),
    });
  });

  const handleVisits = async (chatId: string, reply: (text: string, opts?: object) => Promise<unknown>) => {
    const client = await prisma.client.findUnique({
      where: { telegramChatId: chatId },
      select: { id: true },
    });
    if (!client) {
      await reply("У вас пока нет привязанных записей. Нажмите «✨ Записаться» ниже.");
      return;
    }

    const bookings = await prisma.booking.findMany({
      where: {
        clientId: client.id,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
      },
      orderBy: { startsAt: "asc" },
      take: 10,
      include: { master: true, service: true },
    });

    if (bookings.length === 0) {
      await reply("Активных записей сейчас нет.");
      return;
    }

    for (const b of bookings) {
      const kb = new InlineKeyboard()
        .webApp("🗓 Перенести", getMiniAppUrl("/tg?tab=visits"))
        .text("❌ Отменить", `cb:cancel:${b.id}`);
      await reply(
        `📅 <b>${formatMoscowDateTime(b.startsAt)}</b>\n` +
          `${b.service.name}\n` +
          `Специалист: ${b.master.name}`,
        { parse_mode: "HTML", reply_markup: kb }
      );
    }
  };

  bot.command("visits", (ctx) =>
    handleVisits(String(ctx.chat.id), (t, o) => ctx.reply(t, o))
  );
  bot.hears("📅 Мои записи", (ctx) =>
    handleVisits(String(ctx.chat.id), (t, o) => ctx.reply(t, o))
  );

  const sendContacts = (ctx: { reply: (t: string, o?: object) => Promise<unknown> }) =>
    ctx.reply(
      `📍 <b>VELOURS Clinic</b>\n\n` +
        `Адрес: ${CLINIC_INFO.city}, ${CLINIC_INFO.address}\n` +
        `Метро: ${CLINIC_INFO.metro}\n` +
        `График: ${CLINIC_INFO.hours}\n` +
        `Телефон: ${CLINIC_INFO.phone}`,
      { parse_mode: "HTML" }
    );

  bot.command("contacts", sendContacts);
  bot.hears("📍 Контакты", sendContacts);

  bot.callbackQuery(/^cb:confirm:(.+)$/, async (ctx) => {
    const bookingId = ctx.match[1];
    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CONFIRMED,
        clientConfirmedAt: new Date(),
      },
    });
    await ctx.answerCallbackQuery({ text: "Визит подтверждён!" });
    await ctx.editMessageReplyMarkup({ reply_markup: undefined });
    await ctx.reply("✅ Спасибо! Мы подтвердили ваш визит и ждём вас.");
  });

  bot.callbackQuery(/^cb:reschedule:(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const kb = new InlineKeyboard().webApp(
      "Открыть «Мои записи»",
      getMiniAppUrl("/tg?tab=visits")
    );
    await ctx.reply("Выберите новое удобное время в Mini App:", {
      reply_markup: kb,
    });
  });

  bot.callbackQuery(/^cb:cancel:(.+)$/, async (ctx) => {
    const bookingId = ctx.match[1];
    try {
      await cancelBooking({
        bookingId,
        reason: "Отменено клиентом в Telegram-боте",
        actorTelegramChatId: String(ctx.from.id),
      });
      await ctx.answerCallbackQuery({ text: "Запись отменена" });
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      await ctx.reply("Запись отменена. Вы всегда можете выбрать новую дату.");
    } catch {
      await ctx.answerCallbackQuery({
        text: "Не удалось отменить эту запись",
        show_alert: true,
      });
    }
  });

  bot.callbackQuery(/^cb:rate:([^:]+):([1-5])$/, async (ctx) => {
    const bookingId = ctx.match[1];
    const rating = Number(ctx.match[2]);
    const chatId = String(ctx.from.id);

    await prisma.botSessionState.upsert({
      where: { telegramChatId: chatId },
      update: { step: "AWAITING_REVIEW_TEXT", bookingId, rating },
      create: { telegramChatId: chatId, step: "AWAITING_REVIEW_TEXT", bookingId, rating },
    });

    const skipKb = new InlineKeyboard().text(
      "Отправить без комментария",
      `cb:rate_skip:${bookingId}`
    );

    await ctx.answerCallbackQuery({ text: `Оценка ${rating}/5 сохранена` });
    await ctx.reply(
      `Спасибо за оценку <b>${rating} / 5</b>! Напишите, пожалуйста, пару слов о визите или нажмите кнопку ниже:`,
      { parse_mode: "HTML", reply_markup: skipKb }
    );
  });

  bot.callbackQuery(/^cb:rate_skip:(.+)$/, async (ctx) => {
    const bookingId = ctx.match[1];
    const chatId = String(ctx.from.id);
    const state = await prisma.botSessionState.findUnique({
      where: { telegramChatId: chatId },
    });

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { client: true, service: true, review: true },
    });

    if (booking && !booking.review) {
      await prisma.review.create({
        data: {
          bookingId: booking.id,
          masterId: booking.masterId,
          clientId: booking.clientId,
          authorName: booking.client.name,
          serviceName: booking.service.name,
          rating: state?.rating ?? 5,
          comment: "Оценка без текстового комментария",
          isPublished: false,
        },
      });
    }

    await prisma.botSessionState.deleteMany({ where: { telegramChatId: chatId } });
    await ctx.answerCallbackQuery({ text: "Спасибо за отзыв!" });
    await ctx.reply("💛 Благодарим за вашу оценку!");
  });

  bot.on("message:text", async (ctx) => {
    const chatId = String(ctx.chat.id);
    const state = await prisma.botSessionState.findUnique({
      where: { telegramChatId: chatId },
    });
    if (!state || state.step !== "AWAITING_REVIEW_TEXT" || !state.bookingId) {
      return;
    }

    const booking = await prisma.booking.findUnique({
      where: { id: state.bookingId },
      include: { client: true, service: true, review: true },
    });

    if (booking && !booking.review) {
      await prisma.review.create({
        data: {
          bookingId: booking.id,
          masterId: booking.masterId,
          clientId: booking.clientId,
          authorName: booking.client.name,
          serviceName: booking.service.name,
          rating: state.rating ?? 5,
          comment: ctx.message.text.trim(),
          isPublished: false,
        },
      });
    }

    await prisma.botSessionState.deleteMany({ where: { telegramChatId: chatId } });
    await ctx.reply(
      "💛 Спасибо за ваш отзыв! Он передан администратору клиники и скоро появится на сайте."
    );
  });

  return bot;
}
