# SlotExam

Telegram Mini App для записи на экзамены, зачёты, коллоквиумы и лабораторные работы. Преподаватель публикует расписание и задаёт аудитории. Студент выбирает время, переносит или отменяет запись в пределах срока, заданного преподавателем.

## Локальный запуск

Для бэкенда нужен .NET 8 и PostgreSQL. Базу из репозитория можно запустить командой `docker compose up -d db`. Проверьте её готовность командой `docker compose exec db pg_isready -U postgres -d university_booking`. При остановке контейнера через `docker compose down` данные сохраняются в томе `postgres_data`.

Перед запуском API задайте переменные окружения.

| Переменная | Значение |
| --- | --- |
| `ConnectionStrings__Default` | Строка подключения Npgsql. Для локальной базы из Compose — `Host=localhost;Port=5432;Database=university_booking;Username=postgres;Password=postgres`. |
| `Telegram__BotToken` | Токен бота для проверки входа. Храните его только на стороне API. |
| `Cors__Origins__0` | Точный адрес фронтенда, например `http://localhost:5173`. |
| `ASPNETCORE_URLS` | Адрес API, например `http://localhost:8080`. |

Примените миграции и запустите API.

```sh
dotnet run --project backend/Web --no-launch-profile -- --migrate
dotnet run --project backend/Web --no-launch-profile
```

Запрос `GET /healthz` к готовому серверу вернёт `{"status":"ready"}`. Запуск фронтенда описан в [frontend/README.md](frontend/README.md).

## Вузы, группы и роли

Добавьте в справочник вузы и группы, доступные при заполнении профиля. Замените имена в примере данными вашей команды.

```sql
INSERT INTO universities ("Id", "Name")
VALUES (gen_random_uuid(), 'Название университета')
ON CONFLICT ("Name") DO NOTHING;

INSERT INTO groups ("Id", "UniversityId", "Name")
SELECT gen_random_uuid(), "Id", 'Название группы'
FROM universities WHERE "Name" = 'Название университета'
ON CONFLICT ("Name") DO NOTHING;
```

Для выдачи прав организатора найдите пользователя по `"TelegramId"` в таблице `users` после его первого входа и установите `"IsCreator" = true`. При следующем открытии приложения он сможет создавать мероприятия.

## Проверки

`python3 backend/tests/api_smoke.py` проверяет авторизацию, права, публикацию, аудитории, гонку за последнее место, перенос и отмену. Скрипту нужны запущенный API с тестовым `Telegram__BotToken` и отдельная база с применёнными миграциями. Задайте `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` и при необходимости `PGPASSWORD` для `psql`. Передайте адрес API через `SLOTEXAM_TEST_API`; по умолчанию используется `http://127.0.0.1:5089`.
