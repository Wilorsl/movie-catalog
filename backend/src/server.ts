import cors from 'cors'
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import express, {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseCreateMediaEntry, type CreateMediaEntry } from './media.js'
import { calculateSummary, type SummaryItem } from './summary.js'

const app = express()
const port = Number(process.env.PORT ?? 3001)
const supabaseUrl = process.env.SUPABASE_URL
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY
const clientOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173']

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Задайте SUPABASE_URL и SUPABASE_PUBLISHABLE_KEY для backend API.',
  )
}

type AuthContext = {
  user: User
  supabase: SupabaseClient
}

declare global {
  namespace Express {
    interface Locals {
      authContext?: AuthContext
    }
  }
}

app.use(cors({ origin: clientOrigins }))
app.use(express.json({ limit: '100kb' }))

const frontendDist = fileURLToPath(new URL('../../frontend/dist', import.meta.url))
app.use(express.static(frontendDist))

app.get('/api/health', (_request: Request, response: Response) => {
  response.json({ status: 'ok', service: 'movie-catalog-api' })
})

const requireAuth: RequestHandler = async (
  request: Request,
  response: Response,
  next: NextFunction,
) => {
  const authorization = request.header('Authorization')
  const match = authorization?.match(/^Bearer\s+(\S+)$/i)
  if (!match) {
    response.status(401).json({ error: 'Требуется токен сессии.' })
    return
  }

  const token = match[1]
  const supabase = createClient(supabaseUrl, supabasePublishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) {
    if (error && error.status !== 400 && error.status !== 401 && error.status !== 403) {
      console.error('Supabase token verification failed:', error.message)
      response.status(502).json({ error: 'Не удалось проверить токен через Supabase.' })
      return
    }
    response.status(401).json({ error: 'Токен сессии недействителен или истёк.' })
    return
  }

  response.set('Cache-Control', 'private, no-store')
  response.locals.authContext = { user: data.user, supabase }
  next()
}

function getAuthContext(response: Response): AuthContext {
  const context = response.locals.authContext
  if (!context) {
    throw new Error('Контекст авторизации не установлен.')
  }
  return context
}

const mediaColumns =
  'id, title, description, kind, genre_id, release_year, status, rating, is_favorite'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toMediaItem(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    kind: row.kind,
    genre: row.genre_id,
    releaseYear: row.release_year,
    status: row.status,
    rating: row.rating,
    isFavorite: row.is_favorite,
  }
}

function isSummaryItem(value: unknown): value is {
  kind: SummaryItem['kind']
  status: SummaryItem['status']
  rating: number | null
  is_favorite: boolean
} {
  if (!isRecord(value)) return false
  return (
    (value.kind === 'movie' || value.kind === 'series') &&
    (value.status === 'planned' ||
      value.status === 'watching' ||
      value.status === 'watched') &&
    (value.rating === null ||
      (typeof value.rating === 'number' &&
        Number.isInteger(value.rating) &&
        value.rating >= 1 &&
        value.rating <= 10)) &&
    typeof value.is_favorite === 'boolean'
  )
}

function toDatabaseRow(ownerId: string, entry: CreateMediaEntry) {
  return {
    owner_id: ownerId,
    title: entry.title,
    description: entry.description,
    kind: entry.kind,
    genre_id: entry.genre,
    release_year: entry.releaseYear,
    status: entry.status,
    rating: entry.rating,
    is_favorite: entry.isFavorite,
  }
}

app.post(
  '/api/media',
  requireAuth,
  async (request: Request, response: Response) => {
    const parsed = parseCreateMediaEntry(request.body)
    if ('error' in parsed) {
      response.status(400).json({ error: parsed.error })
      return
    }

    const { user, supabase } = getAuthContext(response)
    const { data, error } = await supabase
      .from('media_entries')
      .insert(toDatabaseRow(user.id, parsed.entry))
      .select(mediaColumns)
      .single()

    if (error) {
      if (error.code === '23503' || error.code === '23514') {
        response.status(400).json({ error: 'Проверьте жанр и значения записи.' })
        return
      }
      if (error.code === '42501') {
        response.status(403).json({ error: 'Запись запрещена политикой доступа.' })
        return
      }
      console.error('Supabase insert failed:', error.message)
      response.status(502).json({ error: 'Не удалось сохранить запись в Supabase.' })
      return
    }

    if (!isRecord(data)) {
      response.status(502).json({ error: 'Supabase не вернул созданную запись.' })
      return
    }
    response.status(201).json(toMediaItem(data))
  },
)

app.get(
  '/api/summary',
  requireAuth,
  async (_request: Request, response: Response) => {
    const { user, supabase } = getAuthContext(response)
    const { data, error } = await supabase
      .from('media_entries')
      .select('kind, status, rating, is_favorite')
      .eq('owner_id', user.id)

    if (error) {
      console.error('Supabase summary query failed:', error.message)
      response.status(502).json({ error: 'Не удалось загрузить сводку из Supabase.' })
      return
    }
    if (!Array.isArray(data) || !data.every(isSummaryItem)) {
      response.status(502).json({ error: 'Supabase вернул данные неверного формата.' })
      return
    }

    response.json(
      calculateSummary(
        data.map(({ kind, status, rating, is_favorite }) => ({
          kind,
          status,
          rating,
          isFavorite: is_favorite,
        })),
      ),
    )
  },
)

app.post('/api/summary', (_request: Request, response: Response) => {
  response.status(405).json({ error: 'Используйте GET /api/summary.' })
})

app.get('/api/media', (_request: Request, response: Response) => {
  response.status(405).json({ error: 'Используйте POST /api/media для создания записи.' })
})

app.use((request: Request, response: Response, next: NextFunction) => {
  if (request.method === 'GET' && !request.path.startsWith('/api/')) {
    response.sendFile(path.join(frontendDist, 'index.html'))
    return
  }
  next()
})

app.use('/api', (_request: Request, response: Response) => {
  response.status(404).json({ error: 'Маршрут API не найден.' })
})

const handleErrors: ErrorRequestHandler = (error, _request, response, _next) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    response.status(400).json({ error: 'Тело запроса должно содержать корректный JSON.' })
    return
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    response.status(413).json({ error: 'Размер запроса превышает допустимый предел.' })
    return
  }

  console.error('Unhandled API error:', error)
  response.status(500).json({ error: 'Внутренняя ошибка API.' })
}

app.use(handleErrors)

app.listen(port, () => {
  console.log(`Movie Catalog API listening on http://localhost:${port}`)
})
