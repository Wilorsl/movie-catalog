# Movie Catalog API

Node.js/Express backend соединяет React с Supabase. Для `POST /api/media` и `GET /api/summary` frontend передаёт `Authorization: Bearer <access_token>` из текущей Supabase-сессии. Backend проверяет токен через Supabase Auth `getUser`, а запросы к таблице выполняет с тем же JWT и publishable key. Вставка получает `owner_id` только из проверенного пользователя; запрос сводки ограничивается RLS-политикой `auth.uid()`. Service role key не используется.

## Запуск

1. Выполните в Supabase SQL Editor `supabase/migrations/20261114210902_initial_media_schema.sql`, `supabase/seed.sql` и `supabase/migrations/20261207103500_authenticated_personal_media.sql`.
2. Скопируйте `backend/.env.example` в `backend/.env` и задайте `SUPABASE_URL` и `SUPABASE_PUBLISHABLE_KEY` проекта. Это publishable key, не service role key. Не добавляйте реальные значения в Git.
3. Скопируйте `frontend/.env.example` в `frontend/.env.local`, задайте `VITE_SUPABASE_URL` и `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Установите зависимости и запустите backend и frontend в отдельных терминалах:

```bash
cd backend
npm ci
npm run dev
```

```bash
cd frontend
npm ci
npm run dev
```

Backend по умолчанию слушает `http://localhost:3001`, frontend — `http://localhost:5173`. `PORT` задаёт порт API, `CLIENT_ORIGIN` — список разрешённых origin через запятую, `VITE_API_URL` — URL backend для frontend. Команды backend автоматически читают `backend/.env`.

Для production:

```bash
cd backend
npm run build
npm start
```

## `GET /api/health`

Публичная проверка доступности backend; не обращается к пользовательским данным.

Ответ `200`:

```json
{
  "status": "ok",
  "service": "movie-catalog-api"
}
```

## Авторизация предметных endpoints

Оба предметных endpoint требуют заголовок:

```http
Authorization: Bearer <access_token>
```

Токен берётся из текущей Supabase Auth-сессии. Клиенту нельзя передавать `owner_id`: при создании сервер использует ID пользователя, полученный от Supabase Auth. Supabase RLS дополнительно ограничивает чтение и запись владельцем сессии.

## `POST /api/media`

Создаёт личную запись в `public.media_entries` через Node API и возвращает сохранённую запись с кодом `201`.

Пример JSON:

```json
{
  "title": "Пример фильма",
  "description": "Описание",
  "kind": "movie",
  "genre": "sci-fi",
  "releaseYear": 2024,
  "status": "watched",
  "rating": 8,
  "isFavorite": true
}
```

Проверяются непустые название (3–100 символов), описание, жанр, тип (`movie`/`series`), год (1888 — текущий год + 10), статус (`planned`/`watching`/`watched`), оценка (целое 1–10 или `null`) и булево `isFavorite`. Неизвестные/лишние поля, включая `owner_id`, не используются.

Успешный ответ:

```json
{
  "id": "uuid",
  "title": "Пример фильма",
  "description": "Описание",
  "kind": "movie",
  "genre": "sci-fi",
  "releaseYear": 2024,
  "status": "watched",
  "rating": 8,
  "isFavorite": true
}
```

## `GET /api/summary`

Читает данные текущего пользователя из Supabase и рассчитывает `total`, `movies`, `series`, распределение по `status`, `favorites`, `ratedCount` и `averageRating`. Средняя оценка округляется до одного знака; без оценок возвращается `null`. Никакие записи для расчёта не принимаются в теле запроса.

Пример ответа `200`:

```json
{
  "total": 1,
  "movies": 1,
  "series": 0,
  "status": {
    "planned": 0,
    "watching": 0,
    "watched": 1
  },
  "favorites": 1,
  "ratedCount": 1,
  "averageRating": 8
}
```

## Ошибки

Все ошибки API возвращаются JSON с полем `error`:

- `400 Bad Request` — некорректный JSON или невалидные данные записи;
- `401 Unauthorized` — отсутствует, недействителен или истёк токен сессии;
- `403 Forbidden` — Supabase RLS запретил операцию;
- `404 Not Found` — неизвестный маршрут API;
- `405 Method Not Allowed` — неверный HTTP-метод для известного endpoint;
- `413 Payload Too Large` — тело запроса больше 100 КБ;
- `502 Bad Gateway` — ошибка Supabase или неожиданная структура ответа.

## Проверка перед сдачей

После входа в приложение создайте запись на `/movies/new`: React отправит JSON в `POST /api/media`, backend проверит JWT и добавит запись в Supabase. Сверьте ответ `201`, запись в Supabase Table Editor и обновившуюся сводку из `GET /api/summary`.

Отдельно проверьте ответы API, не публикуя реальные токены:

```bash
curl -i http://localhost:3001/api/summary
```

Ожидается `401`. Для запроса с авторизацией используйте access token из сессии только локально; не сохраняйте его в документации, shell history или выводе команд:

```bash
curl -i -X POST http://localhost:3001/api/media \
  -H 'Authorization: Bearer <ACCESS_TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{"title":"x","description":"","kind":"movie","genre":"unknown","releaseYear":2024,"status":"watched","rating":11,"isFavorite":true}'
```

Ожидается `400` с описанием некорректного названия. Для проверки разделения данных создайте запись пользователем A, затем войдите пользователем B: сводка B не должна учитывать запись A. Вернитесь в A и убедитесь, что запись по-прежнему присутствует. Приложение сохраняет существующие прямые Supabase операции чтения/редактирования/удаления под RLS; создание и сводка проходят через авторизованный Node API.
