import { useEffect, useState } from 'react'
import { createMediaEntry } from '../services/api'
import {
  deleteMediaEntry,
  getMediaEntries,
  updateMediaEntry,
} from '../services/mediaEntries'
import type { MediaDraft, MediaItem } from '../types/media'

export type MediaLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | {
      status: 'success'
      items: MediaItem[]
      create: (draft: MediaDraft) => Promise<string>
      update: (id: string, draft: MediaDraft) => Promise<void>
      remove: (id: string) => Promise<void>
    }

export function useMediaEntries(ownerId: string): MediaLoad {
  const [items, setItems] = useState<MediaItem[]>([])
  const [load, setLoad] = useState<
    { status: 'loading' } | { status: 'error'; message: string } | { status: 'success' }
  >({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoad({ status: 'loading' })

    getMediaEntries(ownerId, controller.signal)
      .then((entries) => {
        if (active) {
          setItems(entries)
          setLoad({ status: 'success' })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoad({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Не удалось загрузить личные записи.',
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt, ownerId])

  if (load.status === 'error') {
    return {
      ...load,
      retry: () => setAttempt((current) => current + 1),
    }
  }

  if (load.status !== 'success') {
    return load
  }

  async function create(draft: MediaDraft): Promise<string> {
    const entry = await createMediaEntry(draft)
    setItems((current) => [entry, ...current])
    return entry.id
  }

  async function update(id: string, draft: MediaDraft): Promise<void> {
    const entry = await updateMediaEntry(ownerId, id, draft)
    setItems((current) =>
      current.map((item) => (item.id === id ? entry : item)),
    )
  }

  async function remove(id: string): Promise<void> {
    await deleteMediaEntry(ownerId, id)
    setItems((current) => current.filter((item) => item.id !== id))
  }

  return { status: 'success', items, create, update, remove }
}
