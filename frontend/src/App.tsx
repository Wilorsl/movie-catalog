import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { AuthPage } from './pages/AuthPage'
import { useAuth } from './hooks/useAuth'
import { useMediaEntries } from './hooks/useMediaEntries'
import { useGenres } from './hooks/useGenres'
import { MediaDetailsPage } from './pages/MediaDetailsPage'
import { EditMediaPage } from './pages/EditMediaPage'
import { MediaPage } from './pages/MediaPage'
import { NewMediaPage } from './pages/NewMediaPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { MediaLoadPage } from './pages/MediaLoadPage'
import './App.css'

export default function App() {
  const auth = useAuth()

  if (auth.status === 'loading') {
    return <p className="app-status" role="status">Проверяем сессию…</p>
  }

  if (auth.status === 'error') {
    return (
      <p className="app-status" role="alert">
        Не удалось подключиться к Supabase: {auth.message}
      </p>
    )
  }

  if (auth.status === 'unauthenticated') {
    return (
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    )
  }

  return (
    <AuthenticatedApp
      userId={auth.user.id}
      userEmail={auth.email}
      onSignOut={auth.signOut}
    />
  )
}

type AuthenticatedAppProps = {
  userId: string
  userEmail: string
  onSignOut: () => Promise<void>
}

function AuthenticatedApp({
  userId,
  userEmail,
  onSignOut,
}: AuthenticatedAppProps) {
  const {
    load: genreLoad,
    retry: retryGenres,
    refresh: refreshGenres,
  } = useGenres()
  const genres = genreLoad.status === 'success' ? genreLoad.data : []
  const media = useMediaEntries(userId)

  return (
    <Routes>
      <Route
        element={<AppLayout userEmail={userEmail} onSignOut={onSignOut} />}
      >
        <Route index element={<Navigate to="/movies" replace />} />
        <Route path="auth" element={<Navigate to="/movies" replace />} />
        {media.status !== 'success' ? (
          <Route
            path="*"
            element={
              <MediaLoadPage
                load={media}
                onRetry={media.status === 'error' ? media.retry : undefined}
              />
            }
          />
        ) : (
          <>
            <Route
              path="movies"
              element={<MediaPage items={media.items} genres={genres} />}
            />
            <Route
              path="movies/new"
              element={
                <NewMediaPage
                  onCreate={media.create}
                  genreLoad={genreLoad}
                  retryGenres={retryGenres}
                  refreshGenres={refreshGenres}
                />
              }
            />
            <Route
              path="movies/:id"
              element={
                <MediaDetailsPage
                  items={media.items}
                  genres={genres}
                  onDelete={media.remove}
                />
              }
            />
            <Route
              path="movies/:id/edit"
              element={
                <EditMediaPage
                  items={media.items}
                  genreLoad={genreLoad}
                  retryGenres={retryGenres}
                  refreshGenres={refreshGenres}
                  onUpdate={media.update}
                />
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </>
        )}
      </Route>
    </Routes>
  )
}
