# TASKS — План реализации VELOURS Clinic

> **Правило работы:** выполнять строго по одному шагу за раз и не переходить к следующему без явного одобрения пользователя. После каждого шага обязательны проверки `npm.cmd run lint`, `npx.cmd tsc --noEmit` и `npm.cmd run build`.

---

## Шаг 1. Инициализация проекта и визуальная часть (Awwwards-лендинг и многостраничный сайт)

- [x] **1.1.** Инициализировать Next.js (App Router, TypeScript strict, Tailwind CSS) в папке `velours-clinic`, установить зависимости (`three`, `@types/three`, `gsap`, `framer-motion`, `lucide-react`, `zod`), настроить кириллические шрифты (`Cormorant Garamond`, `Manrope`, `JetBrains Mono`), токены тёмной дизайн-системы (обсидиан + шампань-золото) и базовый UI-kit (`Button`, `MetallicCard`, `Badge`, `Modal`, `Header`, `Footer`).
- [x] **1.2.** Реализовать 3D WebGL-сцену (`HeroScene3D` на чистом `three` с DPR clamp, mouse-reactive светом, scroll-параллаксом, корректным `dispose()` и fallback для `prefers-reduced-motion` / отсутствия WebGL) и собрать **главный Awwwards-лендинг (`/`)**: Hero, популярные услуги, скролл-секция философии клиники (GSAP ScrollTrigger), превью врачей-косметологов, слайдер отзывов, контакты/карта и блок Telegram.
- [x] **1.3.** Сверстать внутренние страницы сайта на структурированных мок-данных (готовых к подмене на API в Шаге 3): `/services` (фильтрация по категориям), `/masters` (сетка врачей с ближайшим слотом), `/masters/[slug]` (Hero, описание, теги, слайдер портфолио «До / После» с lightbox, ближайшие слоты, услуги врача, отзывы), `/about` и `/contacts`.
- [x] **1.4.** Сверстать пошаговую страницу онлайн-записи `/booking` (услуга → врач → дата и слот → данные клиента → экран подтверждения с кнопкой deep link «Получать напоминания в Telegram») с поддержкой query-параметров `?master=...&service=...`, а также базовые страницы входа `/login` и мобильный превью-каркас `/tg`.
- [x] **1.5.** Выполнить проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`), проверить адаптивность и отсутствие ошибок, создать Git-репозиторий, сделать первый коммит и отправить изменения в GitHub через `gh` / `git push`.

---

## Шаг 2. База данных Neon (PostgreSQL), Prisma ORM, exclusion constraint, seed и авторизация

- [x] **2.1.** Подключить Prisma ORM (`prisma`, `@prisma/client`), описать полную схему `prisma/schema.prisma` (все модели из `SPEC.md`: `User`, `Master`, `PortfolioItem`, `ServiceCategory`, `Service`, `MasterService`, `WorkingHours`, `ScheduleException`, `Client`, `ClientNote`, `Booking`, `Review`, `NotificationLog`, `BotSessionState`).
- [ ] **2.2.** Дать пользователю подробную пошаговую инструкцию по созданию проекта и БД в Neon (со всеми кликами и получением `DATABASE_URL` / `DIRECT_URL`), создать `.env.example`, применить миграцию с `CREATE EXTENSION IF NOT EXISTS btree_gist;` и `EXCLUDE USING gist` constraint `booking_no_overlap` на `(masterId WITH =, tstzrange(startsAt, endsAt, '[)') WITH &&) WHERE (status IN ('PENDING', 'CONFIRMED'))`. *(SQL-миграция уже сгенерирована, осталось прописать `.env` и выполнить `npm.cmd run db:migrate`.)*
- [x] **2.3.** Написать `prisma/seed.ts` с реалистичными тестовыми данными клиники косметологии (админ `ADMIN`, 4 врача-косметолога `MASTER` с логинами ЛК, портфолио «До / После», категории и 12+ услуг, регулярные графики, исключения, клиенты, тестовые записи и опубликованные отзывы) и выполнить посев БД. *(Скрипт готов, запуск `npm.cmd run db:seed` после подключения Neon.)*
- [x] **2.4.** Реализовать систему авторизации (`jose` JWT в `httpOnly` cookie + `bcryptjs`, `src/lib/auth/*`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, middleware/guards с проверкой ролей `ADMIN` и `MASTER`) и подключить форму `/login`.
- [x] **2.5.** Выполнить проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`).

---

## Шаг 3. Движок расчёта слотов, единый Booking API и подключение сайта к БД

- [ ] **3.1.** Реализовать генератор свободных слотов `src/lib/scheduling/slots.ts` (таймзона клиники, регулярный график, обед, все 5 типов исключений `DAY_OFF`, `VACATION`, `SICK_LEAVE`, `CUSTOM_HOURS`, `EXTRA_BREAK`, пересечение с активными записями, буфер минимального времени до записи).
- [ ] **3.2.** Реализовать единый сервис бронирования `src/lib/booking/service.ts` (`createBooking`, `rescheduleBooking`, `cancelBooking`, `updateBookingStatus`) с нормализацией телефона, генерацией `linkToken`, транзакционной проверкой и перехватом ошибки PostgreSQL `23P01` → доменный конфликт → HTTP `409` со свежим списком слотов.
- [ ] **3.3.** Реализовать публичные API endpoints: `/api/public/services`, `/api/public/masters`, `/api/public/masters/[slug]`, `/api/public/reviews`, `/api/availability`, `/api/bookings` и `/api/bookings/[token]`.
- [ ] **3.4.** Переключить страницы `/`, `/services`, `/masters`, `/masters/[slug]` и `/booking` с мок-данных на реальные данные из PostgreSQL/API, включая обработку `409 Conflict` с автоматическим обновлением слотов и генерацию реальной Telegram deep link `https://t.me/<bot>?start=booking_<token>`.
- [ ] **3.5.** Выполнить проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`).

---

## Шаг 4. Админ-панель (`/admin`) и дашборд аналитики

- [ ] **4.1.** Реализовать защищённый layout `/admin` (роль `ADMIN`, навигация, выход) и модуль управления записями (`/admin/bookings` — таблица/календарь с фильтрами, ручное создание через `createBooking`, перенос, отмена, смена статуса `COMPLETED` / `NO_SHOW`).
- [ ] **4.2.** Реализовать CRUD врачей-косметологов (`/admin/masters` — профиль, slug, грейд, стаж, фото, галерея работ, порядок, активность, привязка логина ЛК и Telegram ID) и CRUD услуг (`/admin/services` — название, категория, длительность, цена, популярность, привязка к врачам).
- [ ] **4.3.** Реализовать редактор расписания врачей (`/admin/schedule` — рабочие дни/часы, обед, управление исключениями `DAY_OFF`, `VACATION`, `SICK_LEAVE`, `CUSTOM_HOURS`, `EXTRA_BREAK`) и модерацию отзывов (`/admin/reviews` — публикация/скрытие, ответ администратора).
- [ ] **4.4.** Реализовать дашборд аналитики (`/admin` / `/api/admin/analytics`): выбор периода (день/неделя/месяц/произвольный) и фильтр по врачу, KPI записей, выручка фактическая (`COMPLETED`) и прогнозируемая (`CONFIRMED`), топ услуг, загрузка врачей %, отмены %, неявки %, возвращаемость клиентов (`>= 2` визитов) и тепловая карта загрузки по дням недели и часам.
- [ ] **4.5.** Выполнить проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`).

---

## Шаг 5. Личный кабинет врача-косметолога (`/master`)

- [ ] **5.1.** Реализовать защищённый layout `/master` (роль `MASTER`, строгая серверная изоляция по `session.masterId`) и раздел своих записей (сегодня / неделя / календарь) со сменой статуса `COMPLETED` и `NO_SHOW`.
- [ ] **5.2.** Реализовать карточку клиента (`/master/clients/[id]`): история прошлых визитов к этому врачу и CRUD приватных клинических заметок (`ClientNote`).
- [ ] **5.3.** Реализовать просмотр своего графика и добавление/запрос исключений (`DAY_OFF`, `VACATION`, `SICK_LEAVE`, `CUSTOM_HOURS`, `EXTRA_BREAK`).
- [ ] **5.4.** Реализовать редактирование своего описания/подхода, управление и сортировку портфолио (для слайдера на `/masters/[slug]`), а также экран личной статистики (записи, выручка, рейтинг, возвращаемость, свои отзывы).
- [ ] **5.5.** Выполнить проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`).

---

## Шаг 6. Telegram Mini App (`/tg`) и единый Telegram-бот (grammY)

- [ ] **6.1.** Реализовать проверку Telegram `initData` (HMAC-SHA256 по стандарту Telegram Bot API) и API для Mini App (`/api/tg/me`, `/api/tg/bookings`, `/api/tg/bookings/[id]/reschedule`, `/api/tg/bookings/[id]/cancel`).
- [ ] **6.2.** Собрать полноценный Telegram Mini App (`/tg`): адаптация к `WebApp.themeParams`, пошаговая запись через единый API бронирования, раздел «Мои записи», перенос и отмена записей.
- [ ] **6.3.** Реализовать единого бота на `grammY` (`src/lib/telegram/bot.ts`, webhook `/api/telegram/webhook` с проверкой `X-Telegram-Bot-Api-Secret-Token`): `/start` (включая `booking_<token>` для привязки записей с сайта), кнопки меню «Записаться» (Mini App), «Мои записи», «Контакты».
- [ ] **6.4.** Реализовать немедленные уведомления клиенту и врачу (создание/перенос/отмена), inline-действия напоминания за 24 ч («Подтвердить» / «Перенести» / «Отменить»), сценарий сбора отзывов (1–5 звёзд + текстовый комментарий через `BotSessionState`), идемпотентность через `NotificationLog` и дать пошаговую инструкцию по настройке бота в BotFather и webhook.
- [ ] **6.5.** Выполнить проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`).

---

## Шаг 7. Планировщик уведомлений, тестирование и деплой

- [ ] **7.1.** Реализовать cron-endpoint `/api/cron/notifications` (защита `CRON_SECRET`): рассылка напоминаний за 24 ч (`REMINDER_24H` с inline-кнопками), за 1 ч (`REMINDER_1H`) и запросов отзыва (`REVIEW_REQUEST` при `COMPLETED` или через 30 минут после окончания визита) с гарантированной идемпотентностью через `NotificationLog(bookingId, type)`.
- [ ] **7.2.** Написать и запустить модульные тесты движка расчёта слотов (`tests/slots.test.ts`) и **интеграционный тест конкурентного бронирования одного и того же слота** (`tests/concurrency.test.ts`, проверка, что проходит ровно 1 запись, остальные получают `409`).
- [ ] **7.3.** Провести E2E-проверку ключевых сценариев (лендинг, `/masters/[slug]` + lightbox, запись `/booking`, вход в `/admin` и аналитика, вход в `/master` и изоляция данных, проверка `/tg` и API безопасности).
- [ ] **7.4.** Подготовить подробную пошаговую инструкцию по финальному деплою: **Neon** (продакшен-БД), **BotFather** (команды, Mini App URL, webhook), **Vercel** (репозиторий, env-переменные, сборка) и **Upstash QStash / cron-job.org** (расписание вызова `/api/cron/notifications`).
- [ ] **7.5.** Выполнить финальную проверку качества (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`, тесты) и отправить финальные изменения в GitHub.
