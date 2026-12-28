import crypto from "node:crypto";
import { BookingSource, BookingStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getAvailableSlotsForMaster,
  type TimeSlot,
} from "@/lib/scheduling/slots";
import { getClinicDateString, getClinicTimeZone } from "@/lib/scheduling/timezone";
import {
  notifyBookingCancelled,
  notifyBookingCreated,
  notifyBookingRescheduled,
  sendReviewRequest,
} from "@/lib/telegram/notifications";

export class BookingValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "BookingValidationError";
  }
}

export class BookingForbiddenError extends Error {
  readonly status = 403;
  constructor(message: string) {
    super(message);
    this.name = "BookingForbiddenError";
  }
}

export class BookingNotFoundError extends Error {
  readonly status = 404;
  constructor(message: string) {
    super(message);
    this.name = "BookingNotFoundError";
  }
}

export class SlotConflictError extends Error {
  readonly status = 409;
  readonly code = "SLOT_CONFLICT";
  readonly date: string;
  readonly availableSlots: TimeSlot[];

  constructor(message: string, date: string, availableSlots: TimeSlot[]) {
    super(message);
    this.name = "SlotConflictError";
    this.date = date;
    this.availableSlots = availableSlots;
  }
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    return `7${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `7${digits}`;
  }
  if (digits.length < 11 || digits.length > 15) {
    throw new BookingValidationError("Укажите корректный номер телефона");
  }
  return digits;
}

export function generateLinkToken(): string {
  return crypto.randomBytes(12).toString("base64url");
}

export function isExclusionConstraintError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: unknown; message?: unknown; meta?: unknown };
  if (e.code === "23P01") return true;
  if (typeof e.message === "string") {
    if (
      e.message.includes("23P01") ||
      e.message.includes("booking_no_overlap") ||
      e.message.toLowerCase().includes("exclusion constraint")
    ) {
      return true;
    }
  }
  if (e.meta && typeof e.meta === "object") {
    const metaStr = JSON.stringify(e.meta);
    if (
      metaStr.includes("23P01") ||
      metaStr.includes("booking_no_overlap")
    ) {
      return true;
    }
  }
  return false;
}

export interface CreateBookingInput {
  masterId?: string;
  masterSlug?: string;
  serviceId?: string;
  serviceSlug?: string;
  startsAt: Date;
  clientName: string;
  clientPhone: string;
  clientEmail?: string | null;
  telegramChatId?: string | null;
  telegramUsername?: string | null;
  comment?: string | null;
  source: BookingSource;
  status?: BookingStatus;
  allowOutsideSchedule?: boolean;
}

export async function createBooking(input: CreateBookingInput) {
  if (Number.isNaN(input.startsAt.getTime())) {
    throw new BookingValidationError("Некорректная дата и время записи");
  }

  const normalizedPhone = normalizePhone(input.clientPhone);
  const trimmedName = input.clientName.trim();
  if (trimmedName.length < 2) {
    throw new BookingValidationError("Укажите имя клиента (минимум 2 символа)");
  }

  const [master, service] = await Promise.all([
    input.masterId
      ? prisma.master.findUnique({ where: { id: input.masterId } })
      : input.masterSlug
        ? prisma.master.findUnique({ where: { slug: input.masterSlug } })
        : Promise.resolve(null),
    input.serviceId
      ? prisma.service.findUnique({ where: { id: input.serviceId } })
      : input.serviceSlug
        ? prisma.service.findUnique({ where: { slug: input.serviceSlug } })
        : Promise.resolve(null),
  ]);

  if (!master || !master.isActive) {
    throw new BookingNotFoundError("Выбранный специалист не найден или недоступен");
  }
  if (!service || !service.isActive) {
    throw new BookingNotFoundError("Выбранная процедура не найдена или недоступна");
  }

  const masterService = await prisma.masterService.findUnique({
    where: {
      masterId_serviceId: { masterId: master.id, serviceId: service.id },
    },
  });

  if (!masterService && !input.allowOutsideSchedule) {
    throw new BookingValidationError(
      "Выбранный специалист не выполняет данную процедуру"
    );
  }

  const durationMinutes =
    masterService?.customDurationMinutes ?? service.durationMinutes;
  const priceCents = masterService?.customPriceCents ?? service.priceCents;
  const endsAt = new Date(input.startsAt.getTime() + durationMinutes * 60_000);
  const timeZone = getClinicTimeZone();
  const dateStr = getClinicDateString(input.startsAt, timeZone);

  if (!input.allowOutsideSchedule) {
    const slots = await getAvailableSlotsForMaster({
      masterId: master.id,
      dateStr,
      durationMinutes,
      minLeadMinutes: input.source === BookingSource.ADMIN ? 0 : 60,
    });
    const exactMatch = slots.some(
      (slot) => new Date(slot.start).getTime() === input.startsAt.getTime()
    );
    if (!exactMatch) {
      throw new SlotConflictError(
        "Выбранное время уже занято или недоступно в расписании. Пожалуйста, выберите другой слот.",
        dateStr,
        slots
      );
    }
  }

  // Resolve or create client record
  let client = await prisma.client.findUnique({
    where: { phone: normalizedPhone },
  });

  if (!client && input.telegramChatId) {
    client = await prisma.client.findUnique({
      where: { telegramChatId: input.telegramChatId },
    });
  }

  if (!client) {
    client = await prisma.client.create({
      data: {
        name: trimmedName,
        phone: normalizedPhone,
        email: input.clientEmail ?? null,
        telegramChatId: input.telegramChatId ?? null,
        telegramUsername: input.telegramUsername ?? null,
      },
    });
  } else {
    client = await prisma.client.update({
      where: { id: client.id },
      data: {
        name: trimmedName,
        ...(input.clientEmail ? { email: input.clientEmail } : {}),
        ...(input.telegramChatId && !client.telegramChatId
          ? { telegramChatId: input.telegramChatId }
          : {}),
        ...(input.telegramUsername ? { telegramUsername: input.telegramUsername } : {}),
      },
    });
  }

  try {
    const booking = await prisma.booking.create({
      data: {
        masterId: master.id,
        serviceId: service.id,
        clientId: client.id,
        startsAt: input.startsAt,
        endsAt,
        priceCents,
        durationMinutes,
        status: input.status ?? BookingStatus.CONFIRMED,
        source: input.source,
        comment: input.comment?.trim() || null,
        linkToken: generateLinkToken(),
      },
      include: {
        master: { select: { id: true, name: true, slug: true, telegramChatId: true } },
        service: { select: { id: true, name: true, slug: true } },
        client: { select: { id: true, name: true, phone: true, telegramChatId: true } },
      },
    });

    void notifyBookingCreated(booking.id).catch((e) =>
      console.error("Telegram notifyBookingCreated error:", e)
    );

    return booking;
  } catch (err) {
    if (isExclusionConstraintError(err)) {
      const freshSlots = await getAvailableSlotsForMaster({
        masterId: master.id,
        dateStr,
        durationMinutes,
        minLeadMinutes: input.source === BookingSource.ADMIN ? 0 : 60,
      });
      throw new SlotConflictError(
        "Этот слот только что заняли. Список доступных окон обновлён.",
        dateStr,
        freshSlots
      );
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new BookingValidationError("Конфликт уникальности записи. Попробуйте ещё раз.");
    }
    throw err;
  }
}

export interface RescheduleBookingInput {
  bookingId: string;
  newStartsAt: Date;
  actorRole?: Role;
  actorMasterId?: string | null;
  actorTelegramChatId?: string;
  allowOutsideSchedule?: boolean;
}

export async function rescheduleBooking(input: RescheduleBookingInput) {
  if (Number.isNaN(input.newStartsAt.getTime())) {
    throw new BookingValidationError("Некорректная новая дата и время");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { client: true },
  });
  if (!booking) {
    throw new BookingNotFoundError("Запись не найдена");
  }

  if (input.actorRole === Role.MASTER && booking.masterId !== input.actorMasterId) {
    throw new BookingForbiddenError("Недостаточно прав для переноса чужой записи");
  }
  if (
    input.actorTelegramChatId &&
    booking.client.telegramChatId !== input.actorTelegramChatId
  ) {
    throw new BookingForbiddenError("Нельзя перенести чужую запись");
  }

  if (
    booking.status !== BookingStatus.PENDING &&
    booking.status !== BookingStatus.CONFIRMED
  ) {
    throw new BookingValidationError("Можно переносить только активные записи");
  }

  const newEndsAt = new Date(
    input.newStartsAt.getTime() + booking.durationMinutes * 60_000
  );
  const dateStr = getClinicDateString(input.newStartsAt, getClinicTimeZone());

  if (!input.allowOutsideSchedule) {
    const slots = await getAvailableSlotsForMaster({
      masterId: booking.masterId,
      dateStr,
      durationMinutes: booking.durationMinutes,
      minLeadMinutes: input.actorRole === Role.ADMIN ? 0 : 60,
      excludeBookingId: booking.id,
    });
    const exactMatch = slots.some(
      (slot) => new Date(slot.start).getTime() === input.newStartsAt.getTime()
    );
    if (!exactMatch) {
      throw new SlotConflictError(
        "Выбранное время занято или недоступно. Выберите другой слот.",
        dateStr,
        slots
      );
    }
  }

  try {
    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        startsAt: input.newStartsAt,
        endsAt: newEndsAt,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        master: { select: { id: true, name: true, slug: true, telegramChatId: true } },
        service: { select: { id: true, name: true, slug: true } },
        client: { select: { id: true, name: true, phone: true, telegramChatId: true } },
      },
    });
    void notifyBookingRescheduled(updated.id).catch((e) =>
      console.error("Telegram notifyBookingRescheduled error:", e)
    );
    return updated;
  } catch (err) {
    if (isExclusionConstraintError(err)) {
      const freshSlots = await getAvailableSlotsForMaster({
        masterId: booking.masterId,
        dateStr,
        durationMinutes: booking.durationMinutes,
        minLeadMinutes: input.actorRole === Role.ADMIN ? 0 : 60,
        excludeBookingId: booking.id,
      });
      throw new SlotConflictError(
        "Этот слот только что заняли. Список доступных окон обновлён.",
        dateStr,
        freshSlots
      );
    }
    throw err;
  }
}

export async function cancelBooking(input: {
  bookingId: string;
  reason?: string;
  actorRole?: Role;
  actorMasterId?: string | null;
  actorTelegramChatId?: string;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { client: true },
  });
  if (!booking) throw new BookingNotFoundError("Запись не найдена");

  if (input.actorRole === Role.MASTER && booking.masterId !== input.actorMasterId) {
    throw new BookingForbiddenError("Недостаточно прав для отмены чужой записи");
  }
  if (
    input.actorTelegramChatId &&
    booking.client.telegramChatId !== input.actorTelegramChatId
  ) {
    throw new BookingForbiddenError("Нельзя отменить чужую запись");
  }

  if (
    booking.status === BookingStatus.COMPLETED ||
    booking.status === BookingStatus.CANCELLED
  ) {
    throw new BookingValidationError("Эту запись уже нельзя отменить");
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: BookingStatus.CANCELLED,
      cancelledReason: input.reason?.trim() || null,
    },
    include: {
      master: { select: { id: true, name: true, slug: true, telegramChatId: true } },
      service: { select: { id: true, name: true, slug: true } },
      client: { select: { id: true, name: true, phone: true, telegramChatId: true } },
    },
  });
  void notifyBookingCancelled(updated.id).catch((e) =>
    console.error("Telegram notifyBookingCancelled error:", e)
  );
  return updated;
}

export async function updateBookingStatus(input: {
  bookingId: string;
  status: BookingStatus;
  actorRole: Role;
  actorMasterId?: string | null;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
  });
  if (!booking) throw new BookingNotFoundError("Запись не найдена");

  if (input.actorRole === Role.MASTER) {
    if (booking.masterId !== input.actorMasterId) {
      throw new BookingForbiddenError("Нельзя менять статус чужой записи");
    }
    if (
      input.status !== BookingStatus.COMPLETED &&
      input.status !== BookingStatus.NO_SHOW
    ) {
      throw new BookingForbiddenError(
        "Врач может переводить запись только в статусы Завершён или Неявка"
      );
    }
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: input.status },
    include: {
      master: { select: { id: true, name: true, slug: true, telegramChatId: true } },
      service: { select: { id: true, name: true, slug: true } },
      client: { select: { id: true, name: true, phone: true, telegramChatId: true } },
    },
  });
  if (input.status === BookingStatus.COMPLETED) {
    void sendReviewRequest(updated.id).catch((e) =>
      console.error("Telegram sendReviewRequest error:", e)
    );
  }
  return updated;
}
