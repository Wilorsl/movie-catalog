import { useState } from 'react'
import type { FormEvent } from 'react'
import { getSupabaseClient } from '../lib/supabase'

export function AuthPage() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      const client = getSupabaseClient()
      if (mode === 'sign-in') {
        const { error: authError } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (authError) {
          throw authError
        }
      } else {
        const { data, error: authError } = await client.auth.signUp({
          email: email.trim(),
          password,
        })
        if (authError) {
          throw authError
        }
        if (!data.session) {
          setMessage(
            'Регистрация создана. Подтвердите адрес электронной почты, затем войдите.',
          )
        }
      }
    } catch (authError) {
      setError(
        authError instanceof Error
          ? authError.message
          : 'Не удалось выполнить запрос авторизации.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode: 'sign-in' | 'sign-up') {
    setMode(nextMode)
    setError('')
    setMessage('')
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">КиноКаталог</p>
        <h1 id="auth-title">
          {mode === 'sign-in' ? 'Вход в аккаунт' : 'Создание аккаунта'}
        </h1>
        <p className="auth-card__description">
          Войдите, чтобы просматривать и сохранять свою личную коллекцию.
        </p>
        <form className="media-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="auth-email">Электронная почта</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="auth-password">Пароль</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={
                mode === 'sign-in' ? 'current-password' : 'new-password'
              }
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {message && <p role="status">{message}</p>}
          <button className="button-link" type="submit" disabled={submitting}>
            {submitting
              ? 'Подождите…'
              : mode === 'sign-in'
                ? 'Войти'
                : 'Зарегистрироваться'}
          </button>
        </form>
        <p className="auth-card__switch">
          {mode === 'sign-in' ? 'Нет аккаунта?' : 'Уже зарегистрированы?'}{' '}
          <button
            className="text-button"
            type="button"
            onClick={() =>
              changeMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')
            }
          >
            {mode === 'sign-in' ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </p>
      </section>
    </main>
  )
}
