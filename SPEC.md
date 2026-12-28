# SPEC — Техническая спецификация VELOURS Clinic

## 1. Технологический стек и среда разработки

| Слой | Технология | Назначение |
| --- | --- | --- |
| Фреймворк | Next.js (App Router, TypeScript strict) | SSR/RSC сайт, API routes, `/admin`, `/master`, `/tg` |
| Стили и UI | Tailwind CSS v4, `lucide-react` | Тёмная дизайн-система, иконки, адаптивная вёрстка |
| 3D / Анимации | `three` (чистый WebGL, без R3F), `gsap` (ScrollTrigger), `framer-motion` | Hero 3D-сцена, скролл-хореография, микро-анимации UI (без конфликтов с React 19) |
| Формы и валидация | `zod` | Валидация всех API payload и форм |
| База данных | Neon (PostgreSQL) + `btree_gist` | Хранение данных и БД-уровень защиты от овербукинга |
| ORM | Prisma ORM (`prisma` + `@prisma/client`) | Схема, миграции, типобезопасный доступ к БД |
| Авторизация | `jose` (JWT HS256 в `httpOnly` cookie) + `bcryptjs` | RBAC для `ADMIN` и `MASTER` |
| Telegram | `grammY` + WebApp `initData` HMAC-SHA256 | Единый бот (webhook) и аутентификация Mini App |
| Хранилище медиа | URL-based / Vercel Blob (опционально) или локальный `/public/images` на этапе витрины | Фото специалистов и портфолио «До / После» |
| Тестирование | Vitest / Node test runner + Playwright (в Шаге 7) | Юнит-тесты слотов, тест конкурентного бронирования, E2E |
| Деплой и Cron | Vercel + Neon + Upstash QStash / cron-job.org | Хостинг и вызов `/api/cron/notifications` |

> **Особенность окружения Windows PowerShell:** политика выполнения скриптов блокирует `npm.ps1` и `npx.ps1`. Все команды npm/npx запускать через **`npm.cmd`** и **`npx.cmd`**.

---

## 2. Структура директорий проекта

```text
velours-clinic/
├── PRD.md
├── SPEC.md
├── TASKS.md
├── .env.example
├── next.config.ts
├── tsconfig.json
├── eslint.config.mjs
├── package.json
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   │   └── <timestamp>_init/
│   │       └── migration.sql      # включая btree_gist + EXCLUDE constraint
│   └── seed.ts
├── public/
│   └── images/                    # фото клиники, процедур, специалистов, портфолио
├── src/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx             # шрифты Cormorant Garamond, Manrope, JetBrains Mono
│   │   ├── page.tsx               # Awwwards-лендинг (/)
│   │   ├── services/page.tsx      # каталог услуг
│   │   ├── masters/
│   │   │   ├── page.tsx           # список специалистов
│   │   │   └── [slug]/page.tsx    # страница врача со слайдером, lightbox и слотами
│   │   ├── booking/page.tsx       # пошаговая онлайн-запись (?master=...&service=...)
│   │   ├── about/page.tsx         # о клинике
│   │   ├── contacts/page.tsx      # контакты и карта
│   │   ├── login/page.tsx         # вход для ADMIN и MASTER
│   │   ├── admin/                 # админ-панель (layout + страницы)
│   │   ├── master/                # ЛК врача-косметолога (layout + страницы)
│   │   ├── tg/page.tsx            # Telegram Mini App
│   │   └── api/
│   │       ├── auth/              # login, logout, me
│   │       ├── public/            # services, masters, masters/[slug], reviews
│   │       ├── availability/      # GET расчёт свободных слотов
│   │       ├── bookings/          # POST создание, GET/PATCH по manage-токену/авторизации
│   │       ├── admin/             # CRUD masters, services, schedule, bookings, reviews, analytics
│   │       ├── master/            # bookings, clients/[id], notes, schedule, exceptions, profile, portfolio, stats
│   │       ├── tg/                # auth/init, bookings, bookings/[id]/reschedule, bookings/[id]/cancel
│   │       ├── telegram/webhook/  # POST grammY webhook
│   │       └── cron/notifications/# GET/POST отправка напоминаний и запросов отзывов
│   ├── components/
│   │   ├── layout/                # Header, Footer, SmoothMotionShell, CustomCursor
│   │   ├── landing/               # HeroScene3D, HeroSection, PhilosophyScroll, ServicesShowcase, MastersPreview, ReviewsCarousel, ContactsBand
│   │   ├── masters/               # MasterCard, PortfolioLightbox, MasterSlots
│   │   ├── booking/               # BookingWizard, SlotPicker
│   │   ├── admin/                 # AnalyticsCharts, Heatmap, ScheduleEditor, CrudModals
│   │   ├── master/                # MasterCalendar, ClientDrawer, PortfolioManager
│   │   ├── tg/                    # MiniAppShell, TgBookingFlow, TgMyBookings
│   │   └── ui/                    # Button, MetallicCard, Modal, Badge, Toast, Skeleton
│   └── lib/
│       ├── env.ts                 # валидация env через zod
│       ├── prisma.ts              # singleton PrismaClient
│       ├── auth/                  # jwt.ts, password.ts, session.ts, rbac.ts
│       ├── scheduling/            # slots.ts, timezone.ts, types.ts
│       ├── booking/               # service.ts (единая точка создания/переноса/отмены)
│       ├── telegram/              # bot.ts, initData.ts, notifications.ts, deepLink.ts
│       ├── analytics/             # metrics.ts
│       ├── validators/            # zod-схемы
│       └── mock-data.ts           # начальные данные для Шага 1 (до подключения БД в Шаге 2)
└── tests/
    ├── slots.test.ts
    ├── concurrency.test.ts
    └── e2e/
```

---

## 3. Дизайн-система и 3D / анимационная архитектура

### Токены Tailwind / CSS (`globals.css`)
- `--bg-void: #070709` — основной фон;
- `--bg-surface: #0f0f14` — карточки и панели;
- `--bg-elevated: #16161d` — модалки, выпадающие списки, hover-поверхности;
- `--gold-primary: #d8b98a` — шампань-золото;
- `--gold-light: #efe0c6` — блики и активные состояния;
- `--gold-dim: rgba(216, 185, 138, 0.14)` — тонкие металлические бордеры;
- `--ink-primary: #f5f2eb` — основной текст;
- `--ink-muted: #a6a096` — вторичный текст;
- `--status-ok: #6ea88b`, `--status-warn: #d4a66a`, `--status-danger: #c96d6d`.

### Шрифты (`next/font/google` с `subsets: ["latin", "cyrillic"]`)
- `--font-display`: `Cormorant_Garamond` (400, 500, 600, italic 400).
- `--font-sans`: `Manrope` (300, 400, 500, 600, 700).
- `--font-mono`: `JetBrains_Mono` (400, 500).

### 3D WebGL-сцена (`src/components/landing/HeroScene3D.tsx`)
- Использует чистый `three`: `WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" })`, `setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
- Центральный объект: скульптурный тор/искажённая сфера с `MeshPhysicalMaterial` (шампань-металл + стеклянная рефракция, низкая шероховатость, процедурный environment map через `PMREMGenerator` и `RoomEnvironment`, мягкий тёплый key light + холодный rim light) и тонкие золотые орбитальные частицы.
- Реакция на указатель мыши (плавный lerp) и scroll progress.
- **Производительность и очистка:** остановка `requestAnimationFrame` при `document.hidden` или выходе из viewport (`IntersectionObserver`), полный `dispose()` геометрий/материалов/текстур/рендерера при размонтировании, автоматический CSS-gradient fallback при ошибке WebGL или `prefers-reduced-motion: reduce`.

### Анимации (`gsap` + `framer-motion`)
- `gsap` + `ScrollTrigger`: всегда регистрировать внутри `useEffect` и оборачивать в `gsap.context()` с вызовом `ctx.revert()` в cleanup.
- `framer-motion`: использовать `<MotionConfig reducedMotion="user">`, плавные кривые `[0.22, 1, 0.36, 1]`, shared-layout индикаторы в фильтрах/табах.
- Металлические карточки (`MetallicCard`): отслеживают позицию курсора через CSS-переменные `--mx`, `--my` для мягкого радиального отражения на границе и поверхности.

---

## 4. Схема базы данных (PostgreSQL / Neon + Prisma)

### Модели Prisma

1. **`User`** — учётная запись для входа в `/admin` и `/master`.
   - `id` (String, cuid), `email` (unique), `passwordHash`, `role` (`ADMIN | MASTER`), `createdAt`, `updatedAt`.
   - Связь 1:1 с `Master?`.
2. **`Master`** — врач-косметолог.
   - `id` (cuid), `userId` (unique, nullable), `slug` (unique), `name`, `grade` (например, «Ведущий врач-дерматокосметолог»), `experienceYears` (Int), `bio` (Text), `approach` (Text), `specializations` (String[]), `photoUrl`, `telegramChatId` (String?, unique), `sortOrder` (Int), `isActive` (Boolean, default true), `createdAt`, `updatedAt`.
3. **`PortfolioItem`** — галерея работ / кейсы «До / После».
   - `id`, `masterId`, `title`, `caption?`, `imageUrl`, `beforeImageUrl?`, `serviceTag?`, `sortOrder` (Int), `createdAt`.
4. **`ServiceCategory`** — категории услуг.
   - `id`, `slug` (unique), `name`, `description?`, `sortOrder`.
5. **`Service`** — процедуры клиники.
   - `id`, `categoryId`, `slug` (unique), `name`, `description`, `durationMinutes` (Int), `priceCents` (Int), `isPopular` (Boolean), `isActive` (Boolean), `sortOrder`.
6. **`MasterService`** — привязка услуг к врачам (опциональная персональная цена/длительность).
   - `masterId`, `serviceId`, `customPriceCents?`, `customDurationMinutes?`, `@@id([masterId, serviceId])`.
7. **`WorkingHours`** — регулярный график врача по дням недели.
   - `id`, `masterId`, `dayOfWeek` (0 = Вс .. 6 = Сб), `isWorking` (Boolean), `startTime` (String `"10:00"`), `endTime` (String `"20:00"`), `breakStart?` (`"14:00"`), `breakEnd?` (`"15:00"`). `@@unique([masterId, dayOfWeek])`.
8. **`ScheduleException`** — исключения по датам.
   - `id`, `masterId`, `date` (Date / `@db.Date`), `type` (`DAY_OFF | VACATION | SICK_LEAVE | CUSTOM_HOURS | EXTRA_BREAK`), `startTime?`, `endTime?`, `reason?`, `status` (`APPROVED | PENDING`, default `APPROVED`), `createdByRole`, `createdAt`.
   - Индекс `[masterId, date]`.
9. **`Client`** — клиент клиники.
   - `id`, `name`, `phone` (unique, нормализован в E.164/цифры), `email?`, `telegramChatId` (String?, unique), `telegramUsername?`, `createdAt`, `updatedAt`.
10. **`ClientNote`** — приватные клинические заметки врача-косметолога о клиенте.
    - `id`, `clientId`, `masterId`, `content` (Text), `createdAt`, `updatedAt`.
    - Доступны только автору (`masterId`) и `ADMIN`.
11. **`Booking`** — запись на процедуру.
    - `id`, `masterId`, `serviceId`, `clientId`, `startsAt` (`Timestamptz`), `endsAt` (`Timestamptz`), `priceCents` (Int, снимок цены на момент записи), `durationMinutes` (Int), `status` (`PENDING | CONFIRMED | COMPLETED | CANCELLED | NO_SHOW`), `source` (`WEB | TELEGRAM_MINIAPP | ADMIN`), `clientConfirmedAt` (Timestamptz?), `comment?`, `linkToken` (String, unique — для deep link `booking_<token>`), `cancelledReason?`, `createdAt`, `updatedAt`.
    - Индексы: `[masterId, startsAt]`, `[clientId, startsAt]`, `[status, startsAt]`.
12. **`Review`** — отзыв клиента.
    - `id`, `bookingId` (unique, nullable), `masterId`, `clientId?`, `authorName`, `serviceName?`, `rating` (Int 1–5), `comment` (Text), `adminReply?`, `isPublished` (Boolean, default false), `createdAt`, `updatedAt`.
13. **`NotificationLog`** — журнал уведомлений для идемпотентности.
    - `id`, `bookingId`, `type` (`CREATED | RESCHEDULED | CANCELLED | REMINDER_24H | REMINDER_1H | REVIEW_REQUEST | MASTER_NEW | MASTER_RESCHEDULED | MASTER_CANCELLED`), `channel` (`TELEGRAM`), `sentAt`, `payload?` (Json).
    - **Уникальный ключ:** `@@unique([bookingId, type])`.
    - При переносе записи (reschedule) либо сбрасывается/пересоздаётся версия `type`, либо добавляется суффикс/поле `eventKey` (в базовой схеме используется `@@unique([bookingId, type])`, а для повторных уведомлений о переносе — `RESCHEDULED:<timestamp>` / отдельная запись в `Audit` либо обновление в таблице).
14. **`BotSessionState`** — состояние диалога в Telegram-боте (ожидание текста отзыва после оценки 1–5 и т.п.).
    - `telegramChatId` (PK), `step` (String), `bookingId?`, `rating?`, `updatedAt`.

### Обязательная SQL-миграция (защита от двойного бронирования)

В миграцию Prisma (`prisma/migrations/<timestamp>_init/migration.sql`) вручную добавляется:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
ADD CONSTRAINT "booking_no_overlap"
EXCLUDE USING gist (
  "masterId" WITH =,
  tstzrange("startsAt", "endsAt", '[)') WITH &&
)
WHERE ("status" IN ('PENDING', 'CONFIRMED'));
```

---

## 5. Алгоритм расчёта слотов и единый Booking Service

### `src/lib/scheduling/slots.ts`
- Единая таймзона клиники: `CLINIC_TZ = "Europe/Moscow"` (вынесена в env `CLINIC_TIMEZONE`).
- Шаг сетки начала слотов: `SLOT_STEP_MINUTES = 15` (или `30`, конфигурируется).
- Для заданных `(masterId, date, durationMinutes)`:
  1. Загрузить регулярный `WorkingHours` по `dayOfWeek` локальной даты в `CLINIC_TZ`.
  2. Загрузить `ScheduleException` со статусом `APPROVED` на эту дату:
     - Если есть `DAY_OFF`, `VACATION` или `SICK_LEAVE` → доступных окон нет (`[]`).
     - Если есть `CUSTOM_HOURS` → заменить границы рабочего дня на `[startTime, endTime]`.
     - Если нет `CUSTOM_HOURS` и регулярный день нерабочий → `[]`.
  3. Сформировать список запрещённых интервалов (в UTC `Date`):
     - регулярный обед `[breakStart, breakEnd]` (если не перекрыт или явно задан);
     - все `EXTRA_BREAK` за эту дату;
     - все активные записи `Booking` со статусом `PENDING` или `CONFIRMED`, пересекающиеся с этим днём.
  4. Пройти шагом `SLOT_STEP_MINUTES` по рабочему интервалу, формируя кандидаты `[candidateStart, candidateStart + durationMinutes)`.
  5. Исключить кандидаты в прошлом (с буфером `MIN_LEAD_MINUTES = 60` для онлайн-записи, `0` для админки) и кандидаты, пересекающиеся с любым запрещённым интервалом.
  6. Вернуть массив слотов `{ start: ISO, end: ISO, label: "10:30" }`.

### `src/lib/booking/service.ts`
Единая точка для сайта, Mini App и админки:
- `createBooking(input)`:
  - Валидация через `zod`.
  - Поиск/создание `Client` по нормализованному телефону (или `telegramChatId`).
  - Расчёт `durationMinutes` и `priceCents` из `MasterService ?? Service`.
  - Внутри `prisma.$transaction` — проверка попадания в рабочие часы и исключения (для `WEB`/`TELEGRAM_MINIAPP` обязательно, для `ADMIN` с опцией override только при подтверждении) и `INSERT Booking` с уникальным `linkToken` (`crypto.randomBytes(16).toString("base64url")`).
  - Перехват ошибки PostgreSQL **`23P01` (`exclusion_violation`)** → возврат доменной ошибки `SlotConflictError` → HTTP **`409 Conflict`** + свежий список свободных слотов на этот день.
  - После успешного коммита — асинхронная отправка уведомлений клиенту (если привязан Telegram) и врачу (через `try/catch`, чтобы сбой Telegram не откатывал созданную запись).
- `rescheduleBooking(...)`: атомарное обновление `startsAt`/`endsAt` (также под защитой `booking_no_overlap` и с перехватом `23P01` → `409`).
- `cancelBooking(...)` и `updateBookingStatus(...)`: проверка прав, смена статуса, отправка уведомления (при `COMPLETED` — запуск запроса отзыва, если он ещё не отправлен по `NotificationLog`).

---

## 6. Авторизация и безопасность

- **`ADMIN` / `MASTER` (cookie JWT):**
  - Подпись HS256 через `jose`, секрет `JWT_SECRET` (минимум 32 символа).
  - Cookie: `velours_session`, `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `maxAge: 7d`.
  - Middleware и серверные guards (`requireRole("ADMIN")`, `requireMasterSession()`).
  - Для роли `MASTER` все выборки и мутации строго фильтруются по `session.masterId` на сервере (даже если клиент подменит `masterId` в запросе).
- **Telegram Mini App (`/tg`):**
  - Клиент передаёт заголовок `X-Telegram-Init-Data`.
  - Сервер проверяет подпись по алгоритму Telegram: `secretKey = HMAC_SHA256("WebAppData", BOT_TOKEN)`, `hash = HMAC_SHA256(secretKey, dataCheckString)`, сравнение через `crypto.timingSafeEqual`, проверка `auth_date` (не старше 24 часов).
- **Telegram Webhook (`/api/telegram/webhook`):**
  - Проверка заголовка `X-Telegram-Bot-Api-Secret-Token === process.env.TELEGRAM_WEBHOOK_SECRET`.
- **Cron (`/api/cron/notifications`):**
  - Проверка заголовка `Authorization: Bearer ${process.env.CRON_SECRET}` (либо подпись Upstash QStash).

---

## 7. Контракты API

### Авторизация
- `POST /api/auth/login` — `{ email, password }` → установка cookie, `{ user: { id, email, role, masterId } }`.
- `POST /api/auth/logout` — очистка cookie.
- `GET /api/auth/me` — текущий пользователь.

### Публичные и запись
- `GET /api/public/services` — категории и активные услуги.
- `GET /api/public/masters` — активные врачи с ближайшим слотом и средним рейтингом.
- `GET /api/public/masters/[slug]` — профиль, портфолио, услуги, отзывы, ближайшие слоты.
- `GET /api/public/reviews` — опубликованные отзывы.
- `GET /api/availability?masterId=...&serviceId=...&date=YYYY-MM-DD` — свободные слоты.
- `POST /api/bookings` — создание записи через `createBooking` (`201` или `409` со свежими слотами).
- `GET /api/bookings/[token]` — просмотр статуса записи по `linkToken`.

### Админ-панель (`/api/admin/*`, роль `ADMIN`)
- `GET/POST /api/admin/masters`, `GET/PATCH/DELETE /api/admin/masters/[id]`
- `POST/PATCH/DELETE /api/admin/masters/[id]/portfolio`
- `GET/POST /api/admin/services`, `PATCH/DELETE /api/admin/services/[id]`
- `GET/PUT /api/admin/masters/[id]/schedule` (регулярный график)
- `GET/POST/DELETE /api/admin/exceptions`
- `GET/POST /api/admin/bookings`, `PATCH /api/admin/bookings/[id]` (перенос, отмена, статус)
- `GET /api/admin/reviews`, `PATCH /api/admin/reviews/[id]` (публикация, ответ)
- `GET /api/admin/analytics?from=...&to=...&masterId=...` (KPI, топ услуг, загрузка, отмены, неявки, возвращаемость, heatmap 7×24)

### ЛК врача-косметолога (`/api/master/*`, роль `MASTER`)
- `GET /api/master/bookings?from=...&to=...`
- `PATCH /api/master/bookings/[id]/status` (`COMPLETED` | `NO_SHOW`)
- `GET /api/master/clients/[id]` (история визитов к этому врачу + приватные заметки)
- `POST/PATCH/DELETE /api/master/notes`
- `GET /api/master/schedule`, `POST/DELETE /api/master/exceptions`
- `GET/PATCH /api/master/profile`, `POST/PATCH/DELETE /api/master/portfolio`
- `GET /api/master/stats?from=...&to=...`

### Telegram
- `GET /api/tg/me` — валидация `initData` и получение/создание `Client`.
- `GET /api/tg/bookings` — записи клиента по `telegramChatId`.
- `POST /api/tg/bookings` — создание записи (`source: TELEGRAM_MINIAPP`).
- `PATCH /api/tg/bookings/[id]/reschedule` — перенос.
- `PATCH /api/tg/bookings/[id]/cancel` — отмена.
- `POST /api/telegram/webhook` — обработчик `grammY`.
- `GET/POST /api/cron/notifications` — поиск и идемпотентная отправка `REMINDER_24H`, `REMINDER_1H`, `REVIEW_REQUEST`.

---

## 8. Переменные окружения (`.env.example`)

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"

# Auth
JWT_SECRET="replace-with-at-least-32-random-chars"

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
CLINIC_TIMEZONE="Europe/Moscow"

# Telegram Bot (grammY)
TELEGRAM_BOT_TOKEN=""
TELEGRAM_BOT_USERNAME=""
TELEGRAM_WEBHOOK_SECRET=""

# Cron Security
CRON_SECRET=""

# Optional Admin Seed
SEED_ADMIN_EMAIL="admin@velours-clinic.ru"
SEED_ADMIN_PASSWORD="ChangeMe123!"
```

---

## 9. Стандарты качества и проверка этапов

После **каждого** шага обязательно выполняются:
1. `npm.cmd run lint` (0 ошибок ESLint).
2. `npx.cmd tsc --noEmit` (0 ошибок TypeScript strict).
3. `npm.cmd run build` (успешная production-сборка Next.js).

Никакие скиллы не подключаются. Все E2E и нагрузочные тесты на конкурентное бронирование вынесены в **Шаг 7**.
