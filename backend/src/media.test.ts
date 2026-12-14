import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseCreateMediaEntry } from './media.js'

const validEntry = {
  title: 'Пример фильма',
  description: 'Описание',
  kind: 'movie',
  genre: 'sci-fi',
  releaseYear: 2024,
  status: 'watched',
  rating: 8,
  isFavorite: true,
}

describe('parseCreateMediaEntry', () => {
  it('accepts a valid entry and ignores client-supplied owner ids', () => {
    const parsed = parseCreateMediaEntry({
      ...validEntry,
      owner_id: 'another-user',
    })

    assert.deepEqual(parsed, { entry: validEntry })
  })

  it('rejects invalid titles, years, and ratings', () => {
    assert.deepEqual(
      parseCreateMediaEntry({ ...validEntry, title: 'x' }),
      { error: 'Название должно содержать от 3 до 100 символов.' },
    )
    assert.deepEqual(
      parseCreateMediaEntry({ ...validEntry, releaseYear: 1887 }),
      { error: 'Укажите корректный год выпуска.' },
    )
    assert.deepEqual(
      parseCreateMediaEntry({ ...validEntry, rating: 11 }),
      { error: 'Оценка должна быть целым числом от 1 до 10 или null.' },
    )
  })
})
