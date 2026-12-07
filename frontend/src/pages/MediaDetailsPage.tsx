import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { Genre } from '../types/genre'
import type { MediaItem } from '../types/media'
import { mediaKindLabels, watchStatusLabels } from '../utils/mediaLabels'

type MediaDetailsPageProps = {
  items: MediaItem[]
  genres: Genre[]
  onDelete: (id: string) => Promise<void>
}

export function MediaDetailsPage({
  items,
  genres,
  onDelete,
}: MediaDetailsPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const item = items.find((mediaItem) => mediaItem.id === id)

  if (!item) {
    return (
      <section className="message-page">
        <p className="eyebrow">Каталог</p>
        <h1>Запись не найдена</h1>
        <p>В каталоге нет фильма или сериала с таким адресом.</p>
        <Link className="text-link" to="/movies">
          Вернуться к каталогу
        </Link>
      </section>
    )
  }

  const currentItem = item
  const genreName =
    genres.find((genre) => genre.id === currentItem.genre)?.name ??
    `Неизвестный жанр (${currentItem.genre})`

  async function handleDelete() {
    if (!window.confirm(`Удалить запись «${currentItem.title}»?`)) {
      return
    }
    setDeleteError('')
    setDeleting(true)
    try {
      await onDelete(currentItem.id)
      navigate('/movies', { replace: true })
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Не удалось удалить запись.',
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <article className="details-page">
      <p className="eyebrow">
        {mediaKindLabels[currentItem.kind]} · {currentItem.releaseYear}
      </p>
      <h1>{currentItem.title}</h1>
      <p className="details-page__description">{currentItem.description}</p>

      <dl className="details-list">
        <div>
          <dt>Жанр</dt>
          <dd>{genreName}</dd>
        </div>
        <div>
          <dt>Статус просмотра</dt>
          <dd>{watchStatusLabels[currentItem.status]}</dd>
        </div>
        <div>
          <dt>Оценка</dt>
          <dd>
            {currentItem.rating === null
              ? 'Не оценено'
              : `${currentItem.rating}/10`}
          </dd>
        </div>
        <div>
          <dt>Избранное</dt>
          <dd>{currentItem.isFavorite ? 'Да' : 'Нет'}</dd>
        </div>
      </dl>

      <Link className="text-link" to="/movies">
        Вернуться к каталогу
      </Link>
      <div className="details-actions">
        <Link className="button-link" to={`/movies/${currentItem.id}/edit`}>
          Редактировать
        </Link>
        <button
          className="danger-button"
          type="button"
          disabled={deleting}
          onClick={handleDelete}
        >
          {deleting ? 'Удаление…' : 'Удалить'}
        </button>
      </div>
      {deleteError && (
        <p className="form-error" role="alert">
          {deleteError}
        </p>
      )}
    </article>
  )
}
