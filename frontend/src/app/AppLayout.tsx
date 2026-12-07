import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'

type AppLayoutProps = {
  userEmail: string
  onSignOut: () => Promise<void>
}

export function AppLayout({ userEmail, onSignOut }: AppLayoutProps) {
  const [signOutError, setSignOutError] = useState('')

  async function handleSignOut() {
    setSignOutError('')
    try {
      await onSignOut()
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : 'Не удалось выйти из аккаунта.',
      )
    }
  }

  return (
    <div className="app">
      <header className="site-header">
        <Link className="brand" to="/movies" aria-label="КиноКаталог — главная">
          <span className="brand__mark" aria-hidden="true">
            К
          </span>
          <span>КиноКаталог</span>
        </Link>
        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink to="/movies" end>
            Каталог
          </NavLink>
          <NavLink to="/movies/new">Добавить</NavLink>
        </nav>
        <div className="account-actions">
          <span className="account-email">{userEmail}</span>
          <button
            className="secondary-button"
            type="button"
            onClick={handleSignOut}
          >
            Выйти
          </button>
        </div>
      </header>
      <main className="main-content">
        {signOutError && <p className="form-error" role="alert">{signOutError}</p>}
        <Outlet />
      </main>
      <footer className="site-footer">
        Ваша личная коллекция историй · Записи сохраняются в вашем аккаунте
      </footer>
    </div>
  )
}
