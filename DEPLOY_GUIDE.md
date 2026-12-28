# DEPLOY GUIDE — Пошаговый деплой VELOURS Clinic

Подробное руководство со всеми кликами, разделами и названиями кнопок для запуска проекта в продакшен.

---

## 1. База данных Neon (PostgreSQL)

*(Локальная БД уже настроена и мигрирована. Для продакшена можно использовать ту же БД или создать отдельную ветку/проект.)*

1. Откройте **https://console.neon.tech** и войдите в проект **`velours-clinic`**.
2. В правом верхнем углу нажмите **Connect**.
3. В окне **Connect to your database**:
   - **Connection pooling = ON** → скопируйте строку (в адресе есть `-pooler`). Удалите `&channel_binding=require` (если есть) и добавьте в конец:
     `?sslmode=require&pgbouncer=true&connect_timeout=30&pool_timeout=30`
     → это ваш **`DATABASE_URL`**.
   - **Connection pooling = OFF** → скопируйте строку без `-pooler`. Добавьте:
     `?sslmode=require&connect_timeout=30`
     → это ваш **`DIRECT_URL`**.
4. Для новой пустой БД примените миграцию (включая расширение `btree_gist` и `booking_no_overlap`) и seed:
   ```powershell
   npm.cmd run db:migrate
   npm.cmd run db:seed
   ```

---

## 2. Настройка Telegram-бота в `@BotFather`

1. В Telegram найдите официального бота **`@BotFather`** и нажмите **Start**.
2. Отправьте `/newbot`.
3. Введите имя: `VELOURS Clinic`.
4. Введите username (оканчивается на `bot`): например, `velours_clinic_moscow_bot`.
5. Скопируйте выданный токен → **`TELEGRAM_BOT_TOKEN`**.
6. Настройте команды: отправьте `/setcommands` → выберите бота → вставьте:
   ```text
   start - Главное меню
   visits - Мои записи
   contacts - Адрес и контакты
   ```
7. Сгенерируйте секрет webhook в PowerShell:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
   ```
   Сохраните как **`TELEGRAM_WEBHOOK_SECRET`**.
8. **После деплоя на Vercel** (когда получите адрес `https://<проект>.vercel.app`):
   - В `@BotFather` отправьте `/setmenubutton` → выберите бота → отправьте URL `https://<проект>.vercel.app/tg` → отправьте название кнопки `Записаться`.
   - Зарегистрируйте webhook одной командой:
     ```powershell
     curl.exe -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" -d "url=https://<проект>.vercel.app/api/telegram/webhook" -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
     ```
   - Проверьте статус webhook:
     `https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getWebhookInfo`

---

## 3. Деплой на Vercel

1. Откройте **https://vercel.com** и нажмите **Sign Up / Log In** (через **Continue with GitHub**).
2. На дашборде нажмите **Add New… → Project**.
3. Найдите репозиторий **`ludmilajarova507/velours-clinic`** и нажмите **Import**.
4. В разделе **Configure Project**:
   - **Framework Preset:** `Next.js` (определится автоматически)
   - **Root Directory:** `./`
   - **Build Command:** `npm run build` *(в `package.json` уже прописано `prisma generate && next build`)*
5. Раскройте секцию **Environment Variables** и добавьте переменные:
   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | строка Neon с `-pooler` и `pgbouncer=true` |
   | `DIRECT_URL` | прямая строка Neon без `-pooler` |
   | `JWT_SECRET` | случайная строка 64 hex-символа |
   | `CRON_SECRET` | случайная строка 64 hex-символа |
   | `CLINIC_TIMEZONE` | `Europe/Moscow` |
   | `NEXT_PUBLIC_APP_URL` | `https://<ваш-проект>.vercel.app` |
   | `TELEGRAM_BOT_TOKEN` | токен из `@BotFather` |
   | `TELEGRAM_BOT_USERNAME` | username бота без `@` |
   | `TELEGRAM_WEBHOOK_SECRET` | секрет webhook из шага 2.7 |
6. Нажмите **Deploy**. Дождитесь завершения сборки (`Ready`).
7. Скопируйте выданный HTTPS-домен (например, `https://velours-clinic.vercel.app`), обновите `NEXT_PUBLIC_APP_URL` (если отличался) и сделайте **Redeploy**, затем выполните пункт 2.8 (настройка webhook и кнопки Mini App в `@BotFather`).

---

## 4. Настройка планировщика Cron (`/api/cron/notifications`)

Endpoint запускает рассылку напоминаний за 24 ч, за 1 ч и запросов отзыва после визита. Благодаря таблице `NotificationLog(bookingId, type)` дубли невозможны.

### Вариант A: `cron-job.org` (бесплатно и просто)
1. Перейдите на **https://cron-job.org**, нажмите **Sign Up** и подтвердите email.
2. В панели нажмите **Create cronjob**.
3. Заполните:
   - **Title:** `VELOURS Clinic Notifications`
   - **URL:** `https://<ваш-проект>.vercel.app/api/cron/notifications`
   - **Execution schedule:** выберите **Every 15 minutes** (каждые 15 минут).
4. Откройте вкладку **Advanced**:
   - **Request method:** `POST` (поддерживается также `GET`).
   - В разделе **Headers** нажмите **Add**:
     - **Key:** `Authorization`
     - **Value:** `Bearer <ваш_CRON_SECRET>`
5. Нажмите **Create**. Для мгновенной проверки нажмите кнопку **Test Run** — должен вернуться статус `200 OK` и JSON `{ "ok": true, ... }`.

### Вариант B: `Upstash QStash`
1. Перейдите на **https://console.upstash.com** → вкладка **QStash**.
2. Откройте раздел **Schedules** и нажмите **Create Schedule**.
3. Заполните:
   - **Destination URL:** `https://<ваш-проект>.vercel.app/api/cron/notifications`
   - **Cron expression:** `*/15 * * * *`
   - **HTTP Method:** `POST`
   - **Headers:** добавьте `Authorization` со значением `Bearer <ваш_CRON_SECRET>`.
4. Нажмите **Schedule** и проверьте доставку в **Logs**.
