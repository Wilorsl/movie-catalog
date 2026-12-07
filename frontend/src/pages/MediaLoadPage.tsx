import type { MediaLoad } from '../hooks/useMediaEntries'

type MediaLoadPageProps = {
  load: MediaLoad
  onRetry?: () => void
}

export function MediaLoadPage({ load, onRetry }: MediaLoadPageProps) {
  if (load.status === 'success') {
    return null
  }

  if (load.status === 'loading') {
    return (
      <section className="message-page" aria-live="polite">
        <p className="eyebrow">Ваша коллекция</p>
        <h1>Загружаем записи…</h1>
      </section>
    )
  }

  return (
    <section className="message-page">
      <p className="eyebrow">Ваша коллекция</p>
      <h1>Не удалось загрузить записи</h1>
      <p role="alert">{load.message}</p>
      {onRetry && (
        <button className="secondary-button" type="button" onClick={onRetry}>
          Повторить
        </button>
      )}
    </section>
  )
}
