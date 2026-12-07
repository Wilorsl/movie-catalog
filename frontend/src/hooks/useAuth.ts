import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { getSupabaseClient } from '../lib/supabase'

type AuthState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'unauthenticated' }
  | { status: 'authenticated'; user: User }

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    let unsubscribe: (() => void) | undefined

    try {
      const client = getSupabaseClient()
      const result = client.auth.onAuthStateChange((_event, session) => {
        setState(
          session
            ? { status: 'authenticated', user: session.user }
            : { status: 'unauthenticated' },
        )
      })
      unsubscribe = () => result.data.subscription.unsubscribe()
    } catch (error) {
      setState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Не удалось инициализировать Supabase Auth.',
      })
    }

    return () => unsubscribe?.()
  }, [])

  async function signOut(): Promise<void> {
    const { error } = await getSupabaseClient().auth.signOut()
    if (error) {
      throw new Error(`Не удалось выйти из аккаунта: ${error.message}`)
    }
  }

  return state.status === 'authenticated'
    ? { ...state, email: state.user.email ?? 'Аккаунт', signOut }
    : { ...state, signOut }
}
