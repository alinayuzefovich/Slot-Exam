# SlotExam — фронтенд

React, TypeScript, Vite. Интерфейс студента и организатора: профиль, запись и перенос, отмена и история, создание расписания, публикация и управление мероприятиями.

## Запуск

Node.js 24 или новее. Из папки `frontend`:

```sh
npm ci
npm run dev
```

Просмотр готовой сборки:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4179
```

## Проверки

```sh
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```

## Vercel

Root Directory: `frontend`. Framework: Vite. Build Command: `npm run build`. Output Directory: `dist`. Настройки сборки — `vercel.json`.

## Данные и роли

Данные сохраняются в браузере. Серверная авторизация, запись между устройствами и доставка сообщений ботом пока не подключены. Для демонстрации роли организатора: «Профиль» → «Демоверсия · настройки роли» → «Изменить роль».

Время демо зафиксировано на 10 ноября 2026, чтобы ноябрьские примеры оставались интерактивными. Ключи хранилища: `slot-exam.figma-demo.v1` и `slot-exam.creator-draft`.
