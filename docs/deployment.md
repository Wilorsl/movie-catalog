# Публикация ЛР 10

## Public HTTPS адреса

- Frontend и Node API: `https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com`
- API health: `https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com/api/health`

Один Express-сервер публикует production-сборку frontend и Node API. Маршруты SPA отдаются из `frontend/dist/index.html`, а `/api/*` обрабатываются backend.

## Production-сборка frontend

```bash
cd frontend
npm ci
VITE_API_URL=https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com npm run build
```

Сборка создаётся в `frontend/dist`; команда копирует `index.html` в `404.html` для SPA fallback. Vite использует `base: '/'`.

## Production-сборка и запуск Node API

```bash
cd backend
npm ci
npm run build
CLIENT_ORIGIN=https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com npm start
```

Backend читает `SUPABASE_URL` и `SUPABASE_PUBLISHABLE_KEY` из `backend/.env`. Frontend использует `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` и `VITE_API_URL`.

## Проверка

```bash
curl https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com/api/health
curl -i https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com/api/summary
curl https://75f11cd0fff5df77-31-31-23-183.serveousercontent.com/movies/new
```

Ожидается `200` для health и SPA-маршрута и `401` для сводки без токена.

Перед сдачей откройте frontend в браузере другого устройства и проверьте регистрацию/вход, CRUD, фильтры и поиск, связанный сценарий, сводку и выход. При включённом подтверждении почты Supabase сначала подтвердите адрес через письмо.
