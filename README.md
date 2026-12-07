# Slot-Exam

Telegram Mini App для записи студентов на экзамены, лабораторные работы, коллоквиумы и зачёты.

## Требования

- Docker Desktop
- Docker Compose

## Запуск PostgreSQL

1. Клонируйте репозиторий и перейдите в его папку.
2. Запустите базу данных:

   docker compose up -d db

3. Проверьте состояние контейнера:

   docker compose ps

4. Проверьте готовность PostgreSQL:

   docker compose exec db pg_isready -U postgres -d university_booking

Ожидаемый результат: accepting connections.

Подключение к базе данных

Если приложение запущено непосредственно на компьютере, используйте:

postgresql+psycopg://postgres:postgres@localhost:5432/slot_exam

Если приложение запущено внутри Docker Compose, адрес базы данных — db:5432. Строка подключения:

postgresql+psycopg://postgres:postgres@db:5432/slot_exam


## Остановка PostgreSQL

Чтобы остановить контейнер, выполните:

docker compose down

Данные сохраняются в Docker volume postgres_data.

Чтобы удалить контейнер и все сохранённые данные базы, выполните:

docker compose down -v

Внимание: эта команда удаляет данные локальной базы.

## Текущий статус

- [x] Локальный PostgreSQL через Docker Compose
- [ ] Подключение бэкенда
- [ ] Миграции Alembic
- [ ] Автоматические проверки GitHub Actions
- [ ] Деплой бэкенда


## Интерфейс SlotExam

Полный интерфейс студента и организатора по макету Figma находится в [`frontend/`](frontend/README.md). Нужен Node.js 24 или новее:

```sh
cd frontend
npm ci
npm run dev
```

Реализованы 31 экран/состояние: профиль, запись и перенос, история, создание расписания, публикация и управление. Данные пока сохраняются в браузере; серверная интеграция и доставка уведомлений не подключены.

- [Реализация и покрытие](docs/IMPLEMENTATION.md)
- [Сравнение с макетом](docs/screenshots/figma-2026-12-07/index.html)
- [Проверки](docs/verification.txt)

Vercel: Root Directory `frontend`, Framework Vite, Build Command `npm run build`, Output Directory `dist`.
