import { useNavigate } from 'react-router'
import { MediaForm } from '../components/MediaForm'
import type { GenresLoad } from '../hooks/useGenres'
import type { MediaDraft } from '../types/media'

type NewMediaPageProps = {
  onCreate: (draft: MediaDraft) => Promise<string>
  genreLoad: GenresLoad
  retryGenres: () => void
  refreshGenres: () => void
}

const emptyMedia: MediaDraft = {
  title: '',
  description: '',
  kind: 'movie',
  genre: '',
  releaseYear: new Date().getFullYear(),
  status: 'planned',
  rating: null,
  isFavorite: false,
}

export function NewMediaPage({
  onCreate,
  genreLoad,
  retryGenres,
  refreshGenres,
}: NewMediaPageProps) {
  const navigate = useNavigate()

  async function handleSave(draft: MediaDraft) {
    const id = await onCreate(draft)
    navigate(`/movies/${id}`)
  }

  return (
    <section className="message-page">
      <p className="eyebrow">Каталог</p>
      <h1>Добавление записи</h1>
      <MediaForm
        initialValues={emptyMedia}
        genreLoad={genreLoad}
        retryGenres={retryGenres}
        refreshGenres={refreshGenres}
        onSave={handleSave}
        onCancel={() => navigate('/movies')}
      />
    </section>
  )
}
