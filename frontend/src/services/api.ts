import { getSupabaseClient } from '../lib/supabase'
import type { MediaDraft, MediaItem } from '../types/media'

export type MediaSummary = {
  total: number
  movies: number
  series: number
  status: {
    planned: number
    watching: number
    watched: number
  }
  favorites: number
  ratedCount: number
  averageRating: number | null
}

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(
  /\/$/,
  '',
)

function isMediaSummary(value: unknown): value is MediaSummary {
  if (typeof value !== 'object' || value === null || !('status' in value)) {
    return false
  }

  return (
    'total' in value &&
    typeof value.total === 'number' &&
    'movies' in value &&
    typeof value.movies === 'number' &&
    'series' in value &&
    typeof value.series === 'number' &&
    typeof value.status === 'object' &&
    value.status !== null &&
    'planned' in value.status &&
    typeof value.status.planned === 'number' &&
    'watching' in value.status &&
    typeof value.status.watching === 'number' &&
    'watched' in value.status &&
    typeof value.status.watched === 'number' &&
    'favorites' in value &&
    typeof value.favorites === 'number' &&
    'ratedCount' in value &&
    typeof value.ratedCount === 'number' &&
    'averageRating' in value &&
    (value.averageRating === null || typeof value.averageRating === 'number')
  )
}

async function readError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string'
    ) {
      return body.error
    }
  } catch {
    // Use the HTTP status when the server does not return a JSON error.
  }

  return `API вернул ошибку ${response.status}.`
}

async function getAuthorizationHeaders(): Promise<Record<string, string>> {
  const { data, error } = await getSupabaseClient().auth.getSession()
  if (error) {
    throw new Error(`Не удалось получить сессию пользователя: ${error.message}`)
  }
  if (!data.session) {
    throw new Error('Войдите в аккаунт, чтобы обратиться к API.')
  }

  return { Authorization: `Bearer ${data.session.access_token}` }
}

function isMediaItem(value: unknown): value is MediaItem {
  if (typeof value !== 'object' || value === null) return false
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'description' in value &&
    typeof value.description === 'string' &&
    'kind' in value &&
    (value.kind === 'movie' || value.kind === 'series') &&
    'genre' in value &&
    typeof value.genre === 'string' &&
    'releaseYear' in value &&
    typeof value.releaseYear === 'number' &&
    'status' in value &&
    (value.status === 'planned' ||
      value.status === 'watching' ||
      value.status === 'watched') &&
    'rating' in value &&
    (value.rating === null || typeof value.rating === 'number') &&
    'isFavorite' in value &&
    typeof value.isFavorite === 'boolean'
  )
}

export async function checkApiHealth(signal: AbortSignal): Promise<void> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/health`, { signal })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error('Backend API недоступен. Запустите backend на порту 3001.')
  }

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  const body: unknown = await response.json()
  if (
    typeof body !== 'object' ||
    body === null ||
    !('status' in body) ||
    body.status !== 'ok'
  ) {
    throw new Error('Backend API вернул неожиданный ответ проверки доступности.')
  }
}

export async function createMediaEntry(draft: MediaDraft): Promise<MediaItem> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/media`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await getAuthorizationHeaders()),
      },
      body: JSON.stringify(draft),
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    if (error instanceof Error) throw error
    throw new Error('Не удалось связаться с backend API.')
  }

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  const body: unknown = await response.json()
  if (!isMediaItem(body)) {
    throw new Error('Backend API вернул созданную запись в неожиданном формате.')
  }

  return body
}

export async function getMediaSummary(signal: AbortSignal): Promise<MediaSummary> {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/summary`, {
      headers: await getAuthorizationHeaders(),
      signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    if (error instanceof Error) throw error
    throw new Error('Не удалось связаться с backend API.')
  }

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  const body: unknown = await response.json()
  if (!isMediaSummary(body)) {
    throw new Error('Backend API вернул сводку в неожиданном формате.')
  }

  return body
}
