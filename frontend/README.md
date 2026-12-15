# SlotExam — фронтенд

React, TypeScript, Vite. Интерфейс студента и организатора: профиль, запись и перенос, отмена и история, создание расписания, публикация и управление мероприятиями.

## Запуск

Node.js 24 или новее. Из папки `frontend`:

```sh
npm ci
npm run dev
```

Для подключения к API задайте `VITE_API_BASE_URL` с суффиксом `/api` и `VITE_TELEGRAM_APP_LINK` с прямой ссылкой на Mini App. Откройте веб-приложение из Telegram. Ссылки `startapp` открывают конкретное мероприятие. Настройки для запуска API описаны в [основном README](../README.md).

При локальной разработке без адреса API доступна демоверсия. Роль организатора выбирается в разделе «Профиль» → «Демоверсия · настройки роли». Демо использует фиксированную дату, чтобы тестовые мероприятия оставались доступны.

Просмотр готовой сборки:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4179
```

Для просмотра именно демоверсии включите `VITE_DEMO_MODE=true` на этапе сборки.

## Проверки

```sh
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```

## Vercel

Root Directory: `frontend`. Framework: Vite. Build Command: `npm run build`. Output Directory: `dist`. Настройки сборки — `vercel.json`.
