# CONTEXT HANDOFF — VELOURS Clinic

> Файл создан по завершении **Шага 5** для безопасного выполнения `/compact` и бесшовного продолжения с **Шага 6**.

## 1. Общий статус проекта
- **Репозиторий:** `https://github.com/ludmilajarova507/velours-clinic` (ветка `main`).
- **Домен:** клиника эстетической косметологии **VELOURS Clinic** (папка `velours-clinic`, все сущности адаптированы: `/masters`, `/masters/[slug]`, `/master`, роль `MASTER`).
- **Стек:** Next.js `15.5.31` (App Router, TypeScript strict), Tailwind CSS v4, чистый `three` (WebGL 3D Hero), `gsap` (`ScrollTrigger`), `framer-motion`, `lucide-react`, `zod`, Prisma `6.19.3` + Neon PostgreSQL (`btree_gist`), `jose` (JWT `httpOnly` cookie), `bcryptjs`.
- **Локальный сервер:** `http://localhost:3000` (команда `npm.cmd run dev -- -p 3000`, в Windows PowerShell использовать **`npm.cmd` / `npx.cmd`**).
- **Скиллы:** никакие скиллы не подключались.

## 2. Что полностью выполнено (Шаги 1–5)
- **Шаг 1 (`61e0f25`):** инициализация, тёмная дизайн-система (обсидиан + шампань-золото), 8 фирменных editorial SVG в `public/images/`, Awwwards-лендинг (`/` с `HeroScene3D`), `/services`, `/masters`, `/masters/[slug]` (слайдер + lightbox), `/booking`, `/about`, `/contacts`, `/login`, превью `/tg`.
- **Шаг 2 (`be6deb4`, `1253304`):** схема Prisma (14 моделей), SQL-миграция с **`btree_gist`** и `EXCLUDE USING gist` constraint **`booking_no_overlap`**, применённая на Neon PostgreSQL; seed-данные (админ, 4 врача, портфолио, 5 категорий, 12 услуг, графики, исключения, 6 клиентов, записи, отзывы); JWT/RBAC авторизация (`src/lib/auth/*`, `src/middleware.ts`, `/api/auth/*`).
  - В `.env` сгенерирован `JWT_SECRET`, добавлены `connect_timeout=30&pool_timeout=30` (Neon `us-east-2` cold start). `.env` исключён из Git.
  - Тестовые логины: `admin@velours-clinic.ru` / `ChangeMe123!`, врачи `elena|sofia|marina|victoria@velours-clinic.ru` / `Master123!`.
- **Шаг 3 (`ec66aa7`):**
  - Движок слотов: `src/lib/scheduling/timezone.ts`, `src/lib/scheduling/slots.ts`.
  - Единый `BookingService`: `src/lib/booking/service.ts` (`createBooking`, `rescheduleBooking`, `cancelBooking`, `updateBookingStatus`, перехват `23P01` → `SlotConflictError` HTTP `409` со свежими слотами).
  - Слой чтения `src/lib/public-data.ts` и API `/api/public/*`, `/api/availability`, `/api/bookings`, `/api/bookings/[token]`.
  - Все страницы сайта (`/`, `/services`, `/masters`, `/masters/[slug]`, `/booking`) переключены на реальную БД Neon.
- **Шаг 4 (`7254153`):**
  - Аналитика `src/lib/analytics/metrics.ts` (факт/прогноз выручки, топ услуг, загрузка %, отмены %, неявки %, возвращаемость ≥ 2 визитов, heatmap 7×11).
  - Admin API (`/api/admin/analytics`, `/bookings`, `/bookings/[id]`, `/masters`, `/masters/[id]`, `/masters/[id]/portfolio`, `/masters/[id]/schedule`, `/services`, `/services/[id]`, `/exceptions`, `/exceptions/[id]`, `/reviews`, `/reviews/[id]`).
  - UI `/admin`, `/admin/bookings`, `/admin/masters`, `/admin/services`, `/admin/schedule`, `/admin/reviews`.
- **Шаг 5:**
  - `requireMasterSession()` в `src/lib/auth/session.ts`.
  - Master API (`/api/master/bookings`, `/bookings/[id]/status`, `/clients/[id]`, `/notes`, `/schedule`, `/exceptions`, `/profile`, `/portfolio`, `/stats`) со строгой серверной изоляцией по `session.masterId`.
  - UI `/master`, `/master/clients/[id]`, `/master/schedule`, `/master/profile`, `/master/stats`.

## 3. Что осталось сделать (Шаги 6–7)
- **Шаг 6. Telegram Mini App (`/tg`) и единый Telegram-бот (`grammY`):**
  - Установить `grammy`.
  - Реализовать проверку `initData` (HMAC-SHA256 по стандарту Telegram) и `/api/tg/*` (`me`, `bookings`, `bookings/[id]/reschedule`, `bookings/[id]/cancel`).
  - Подключить `/tg` к реальному API (тема `WebApp.themeParams`, запись, «Мои записи», перенос/отмена).
  - Единый бот `src/lib/telegram/bot.ts` + `src/lib/telegram/notifications.ts` + webhook `/api/telegram/webhook` (проверка `X-Telegram-Bot-Api-Secret-Token`): `/start` (включая `booking_<token>`), кнопки меню («Записаться», «Мои записи», «Контакты»), немедленные уведомления клиенту и врачу, inline-кнопки за 24 ч («Подтвердить» / «Перенести» / «Отменить»), сбор отзывов (1–5 звёзд + текст через `BotSessionState`), идемпотентность через `NotificationLog(bookingId, type)`.
  - Пошаговая инструкция по настройке бота в **BotFather**.
- **Шаг 7. Планировщик, тестирование и деплой:**
  - Cron endpoint `/api/cron/notifications` (защита `CRON_SECRET`): `REMINDER_24H`, `REMINDER_1H`, `REVIEW_REQUEST` (при `COMPLETED` или +30 мин после окончания).
  - Модульные тесты `tests/slots.test.ts` + интеграционный тест конкурентного бронирования одного слота `tests/concurrency.test.ts` (1 успех, остальные `409`).
  - E2E-проверка ключевых сценариев.
  - Пошаговые инструкции по **Vercel** и **Upstash QStash / cron-job.org**.
