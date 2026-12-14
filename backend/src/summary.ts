export type SummaryItem = {
  kind: 'movie' | 'series'
  status: 'planned' | 'watching' | 'watched'
  rating: number | null
  isFavorite: boolean
}

export type MediaKind = SummaryItem['kind']
export type WatchStatus = SummaryItem['status']

export type MediaSummary = {
  total: number
  movies: number
  series: number
  status: Record<SummaryItem['status'], number>
  favorites: number
  ratedCount: number
  averageRating: number | null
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
