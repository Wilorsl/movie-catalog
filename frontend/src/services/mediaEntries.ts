import { getSupabaseClient } from '../lib/supabase'
import type { MediaDraft, MediaItem } from '../types/media'

const columns =
  'id, title, description, kind, genre_id, release_year, status, rating, is_favorite'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseMediaEntry(value: unknown): MediaItem {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.description !== 'string' ||
    (value.kind !== 'movie' && value.kind !== 'series') ||
    typeof value.genre_id !== 'string' ||
    typeof value.release_year !== 'number' ||
    (value.status !== 'planned' &&
      value.status !== 'watching' &&
      value.status !== 'watched') ||
    (value.rating !== null && typeof value.rating !== 'number') ||
    typeof value.is_favorite !== 'boolean'
  ) {
    throw new Error('Supabase вернул запись с неожиданной структурой.')
  }

  return {
    id: value.id,
    title: value.title,
    description: value.description,
    kind: value.kind,
    genre: value.genre_id,
    releaseYear: value.release_year,
    status: value.status,
    rating: value.rating,
    isFavorite: value.is_favorite,
  }
}

function toDatabaseRow(ownerId: string, draft: MediaDraft) {
  return {
    owner_id: ownerId,
    title: draft.title,
    description: draft.description,
    kind: draft.kind,
    genre_id: draft.genre,
    release_year: draft.releaseYear,
    status: draft.status,
    rating: draft.rating,
    is_favorite: draft.isFavorite,
  }
}

export async function getMediaEntries(
  ownerId: string,
  signal: AbortSignal,
): Promise<MediaItem[]> {
  const { data, error } = await getSupabaseClient()
    .from('media_entries')
    .select(columns)
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
    .abortSignal(signal)

  if (error) {
    throw new Error(`Не удалось загрузить личные записи: ${error.message}`)
  }
  if (!Array.isArray(data)) {
    throw new Error('Supabase вернул неверный формат списка записей.')
  }
  return data.map(parseMediaEntry)
}

export async function createMediaEntry(
  ownerId: string,
  draft: MediaDraft,
): Promise<MediaItem> {
  const { data, error } = await getSupabaseClient()
    .from('media_entries')
    .insert(toDatabaseRow(ownerId, draft))
    .select(columns)
    .single()

  if (error) {
    throw new Error(`Не удалось сохранить запись: ${error.message}`)
  }
  return parseMediaEntry(data)
}

export async function updateMediaEntry(
  ownerId: string,
  id: string,
  draft: MediaDraft,
): Promise<MediaItem> {
  const { data, error } = await getSupabaseClient()
    .from('media_entries')
    .update(toDatabaseRow(ownerId, draft))
    .eq('id', id)
    .eq('owner_id', ownerId)
    .select(columns)
    .single()

  if (error) {
    throw new Error(`Не удалось обновить запись: ${error.message}`)
  }
  return parseMediaEntry(data)
}

export async function deleteMediaEntry(
  ownerId: string,
  id: string,
): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('media_entries')
    .delete()
    .eq('id', id)
    .eq('owner_id', ownerId)
    .select('id')
    .single()

  if (error) {
    throw new Error(`Не удалось удалить запись: ${error.message}`)
  }
  if (!data) {
    throw new Error('Запись не найдена или недоступна для удаления.')
  }
}
