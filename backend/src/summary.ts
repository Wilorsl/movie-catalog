export type SummaryItem = {
  kind: 'movie' | 'series'
  status: 'planned' | 'watching' | 'watched'
  rating: number | null
  isFavorite: boolean
}

export type MediaSummary = {
  total: number
  movies: number
  series: number
  status: Record<SummaryItem['status'], number>
  favorites: number
  ratedCount: number
  averageRating: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function parseSummaryRequest(
  body: unknown,
): { items: SummaryItem[] } | { error: string } {
  if (
    !isRecord(body) ||
    !('items' in body) ||
    !Array.isArray(body.items)
  ) {
    return { error: 'Ожидается объект с массивом items.' }
  }

  if (body.items.length > 1000) {
    return { error: 'В массиве items должно быть не больше 1000 записей.' }
  }

  const items: SummaryItem[] = []
  for (const [index, item] of body.items.entries()) {
    if (!isRecord(item)) {
      return { error: `Запись items[${index}] должна быть объектом.` }
    }

    if (item.kind !== 'movie' && item.kind !== 'series') {
      return {
        error: `Запись items[${index}]: kind должен быть "movie" или "series".`,
      }
    }
    if (
      item.status !== 'planned' &&
      item.status !== 'watching' &&
      item.status !== 'watched'
    ) {
      return {
        error: `Запись items[${index}]: указан неизвестный статус просмотра.`,
      }
    }
    if (
      item.rating !== null &&
      (typeof item.rating !== 'number' ||
        !Number.isInteger(item.rating) ||
        item.rating < 1 ||
        item.rating > 10)
    ) {
      return {
        error: `Запись items[${index}]: оценка должна быть целым числом от 1 до 10 или null.`,
      }
    }
    if (typeof item.isFavorite !== 'boolean') {
      return {
        error: `Запись items[${index}]: isFavorite должен быть логическим значением.`,
      }
    }

    items.push({
      kind: item.kind,
      status: item.status,
      rating: item.rating,
      isFavorite: item.isFavorite,
    })
  }

  return { items }
}

export function calculateSummary(items: SummaryItem[]): MediaSummary {
  const summary: MediaSummary = {
    total: items.length,
    movies: 0,
    series: 0,
    status: { planned: 0, watching: 0, watched: 0 },
    favorites: 0,
    ratedCount: 0,
    averageRating: null,
  }
  let ratingTotal = 0

  for (const item of items) {
    summary[item.kind === 'movie' ? 'movies' : 'series'] += 1
    summary.status[item.status] += 1
    if (item.isFavorite) summary.favorites += 1
    if (item.rating !== null) {
      summary.ratedCount += 1
      ratingTotal += item.rating
    }
  }

  if (summary.ratedCount > 0) {
    summary.averageRating =
      Math.round((ratingTotal / summary.ratedCount) * 10) / 10
  }

  return summary
}
