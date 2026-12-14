import type { MediaKind, WatchStatus } from './summary.js'

export type CreateMediaEntry = {
  title: string
  description: string
  kind: MediaKind
  genre: string
  releaseYear: number
  status: WatchStatus
  rating: number | null
  isFavorite: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function parseCreateMediaEntry(
  body: unknown,
): { entry: CreateMediaEntry } | { error: string } {
  if (!isRecord(body)) {
    return { error: 'Ожидается объект с полями новой записи.' }
  }

  const {
    title,
    description,
    kind,
    genre,
    releaseYear,
    status,
    rating,
    isFavorite,
  } = body

  if (
    typeof title !== 'string' ||
    title.trim().length < 3 ||
    title.trim().length > 100
  ) {
    return { error: 'Название должно содержать от 3 до 100 символов.' }
  }
  if (typeof description !== 'string' || description.trim().length === 0) {
    return { error: 'Описание не должно быть пустым.' }
  }
  if (kind !== 'movie' && kind !== 'series') {
    return { error: 'Тип записи должен быть "movie" или "series".' }
  }
  if (typeof genre !== 'string' || genre.trim().length === 0) {
    return { error: 'Необходимо выбрать жанр.' }
  }
  if (
    typeof releaseYear !== 'number' ||
    !Number.isInteger(releaseYear) ||
    releaseYear < 1888 ||
    releaseYear > new Date().getFullYear() + 10
  ) {
    return { error: 'Укажите корректный год выпуска.' }
  }
  if (
    status !== 'planned' &&
    status !== 'watching' &&
    status !== 'watched'
  ) {
    return { error: 'Указан неизвестный статус просмотра.' }
  }
  if (
    rating !== null &&
    (typeof rating !== 'number' ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 10)
  ) {
    return { error: 'Оценка должна быть целым числом от 1 до 10 или null.' }
  }
  if (typeof isFavorite !== 'boolean') {
    return { error: 'isFavorite должен быть логическим значением.' }
  }

  return {
    entry: {
      title: title.trim(),
      description: description.trim(),
      kind,
      genre: genre.trim(),
      releaseYear,
      status,
      rating,
      isFavorite,
    },
  }
}
