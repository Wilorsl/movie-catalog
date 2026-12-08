import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { MediaCard } from '../components/MediaCard'
import { checkApiHealth, getMediaSummary, type MediaSummary } from '../services/api'
import type { Genre } from '../types/genre'
import type { MediaItem, WatchStatus } from '../types/media'
import { watchStatusLabels } from '../utils/mediaLabels'

type SummaryState =
  | { status: 'loading' }
  | { status: 'success'; summary: MediaSummary }
  | { status: 'error'; message: string }

type ApiAvailability = 'checking' | 'available' | 'unavailable'

type MediaPageProps = {
  items: MediaItem[]
  genres: Genre[]
}

export function MediaPage({ items, genres }: MediaPageProps) {
  const [summaryState, setSummaryState] = useState<SummaryState>({
    status: 'loading',
  })
  const [apiAvailability, setApiAvailability] =
    useState<ApiAvailability>('checking')
  const [retryCount, setRetryCount] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [status, setStatus] = useState<WatchStatus | 'all'>('all')
  const [genreId, setGenreId] = useState('all')
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase()
  const visibleItems = items.filter(
    (item) =>
      item.title.toLocaleLowerCase().includes(normalizedSearch) &&
      (status === 'all' || item.status === status) &&
      (genreId === 'all' || item.genre === genreId),
  )

  useEffect(() => {
    const controller = new AbortController()
    setSummaryState({ status: 'loading' })
    setApiAvailability('checking')

    async function loadSummary() {
      let healthChecked = false
      try {
        await checkApiHealth(controller.signal)
        healthChecked = true
        setApiAvailability('available')
        const summary = await getMediaSummary(items, controller.signal)
        setSummaryState({ status: 'success', summary })
      } catch (error) {
        if (controller.signal.aborted) return
        if (!healthChecked) {
          setApiAvailability('unavailable')
        }
        setSummaryState({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'Не удалось загрузить сводку.',
        })
      }
    }

    void loadSummary()
    return () => controller.abort()
  }, [items, retryCount])

  function handleStatusChange(value: string) {
    if (
      value === 'all' ||
      value === 'planned' ||
      value === 'watching' ||
      value === 'watched'
    ) {
      setStatus(value)
    }
  }

  return (
    <section className="page-section" aria-labelledby="media-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Ваша коллекция</p>
          <h1 id="media-title">Мои фильмы и сериалы</h1>
          <p>Соберите всё, что уже посмотрели или планируете посмотреть.</p>
        </div>
        <Link className="button-link" to="/movies/new">
          Добавить запись
        </Link>
      </div>

      <section className="summary-panel" aria-labelledby="summary-title">
        <div className="summary-panel__heading">
          <div>
            <h2 id="summary-title">Сводка коллекции</h2>
            <p>Данные рассчитывает отдельный backend API.</p>
          </div>
          <span
            className={`api-status${apiAvailability === 'unavailable' ? ' api-status--error' : ''}`}
            role="status"
          >
            {apiAvailability === 'checking'
              ? 'Проверяем API'
              : apiAvailability === 'available'
                ? 'API доступен'
                : 'API недоступен'}
          </span>
        </div>
        {summaryState.status === 'loading' ? (
          <p role="status">Загружаем сводку…</p>
        ) : summaryState.status === 'error' ? (
          <div>
            <p className="form-error" role="alert">{summaryState.message}</p>
            <button
              className="secondary-button"
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Повторить запрос
            </button>
          </div>
        ) : (
          <dl className="summary-grid">
            <div><dt>Всего записей</dt><dd>{summaryState.summary.total}</dd></div>
            <div><dt>Фильмы / сериалы</dt><dd>{summaryState.summary.movies} / {summaryState.summary.series}</dd></div>
            <div><dt>Просмотрено</dt><dd>{summaryState.summary.status.watched}</dd></div>
            <div><dt>Избранное</dt><dd>{summaryState.summary.favorites}</dd></div>
            <div><dt>Средняя оценка</dt><dd>{summaryState.summary.averageRating ?? '—'}</dd></div>
          </dl>
        )}
      </section>

      <div className="media-filter">
        <div className="media-filter__field">
          <label htmlFor="title-search">Поиск по названию</label>
          <input
            id="title-search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
        <div className="media-filter__field">
          <label htmlFor="status-filter">Статус просмотра</label>
          <select
            id="status-filter"
            value={status}
            onChange={(event) => handleStatusChange(event.target.value)}
          >
            <option value="all">Все статусы</option>
            <option value="planned">{watchStatusLabels.planned}</option>
            <option value="watching">{watchStatusLabels.watching}</option>
            <option value="watched">{watchStatusLabels.watched}</option>
          </select>
        </div>
        <div className="media-filter__field">
          <label htmlFor="genre-filter">Жанр</label>
          <select
            id="genre-filter"
            value={genreId}
            onChange={(event) => setGenreId(event.target.value)}
          >
            <option value="all">Все жанры</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            setSearchTerm('')
            setStatus('all')
            setGenreId('all')
          }}
          disabled={
            searchTerm.trim() === '' && status === 'all' && genreId === 'all'
          }
        >
          Сбросить фильтр
        </button>
      </div>
      <p className="media-filter__hint">
        Названия жанров загружаются из справочника.
      </p>

      {items.length === 0 ? (
        <p className="empty-state">В каталоге пока нет фильмов и сериалов.</p>
      ) : visibleItems.length === 0 ? (
        <p className="empty-state">
          По выбранным условиям ничего не найдено.
        </p>
      ) : (
        <div className="media-list">
          {visibleItems.map((item) => (
            <MediaCard key={item.id} item={item} genres={genres} />
          ))}
        </div>
      )}
    </section>
  )
}
