import { afterEach, describe, expect, it, vi } from 'vitest'
import { getSavedEstimates, saveDemoEstimate, type SavedEstimate } from './estimates'
import { STORAGE_KEYS } from './storageKeys'

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    removeItem: (key: string) => {
      data.delete(key)
    },
    data,
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('saved estimates store', () => {
  it('saves new estimates at the top and reads them back', () => {
    const storage = createMemoryStorage()
    vi.stubGlobal('window', { localStorage: storage })
    const record: SavedEstimate = {
      id: 'EST-1',
      createdAt: '2026-12-20T10:00:00.000Z',
      selected: ['web-design'],
      planSlug: 'professional',
      quote: { total: 18_000_000 },
    }
    expect(saveDemoEstimate(record)).toBe(true)
    expect(saveDemoEstimate({ ...record, id: 'EST-2' })).toBe(true)
    expect(getSavedEstimates().map((item) => item.id)).toEqual(['EST-2', 'EST-1'])
    expect(JSON.parse(storage.data.get(STORAGE_KEYS.estimates) || '[]')).toHaveLength(2)
  })

  it('returns an empty list for missing or corrupt data and fails gracefully without storage', () => {
    vi.stubGlobal('window', { localStorage: createMemoryStorage({ [STORAGE_KEYS.estimates]: '{broken' }) })
    expect(getSavedEstimates()).toEqual([])

    const failing = {
      getItem: () => '{broken',
      setItem: () => {
        throw new Error('quota')
      },
    }
    vi.stubGlobal('window', { localStorage: failing })
    expect(saveDemoEstimate({ id: 'EST-3', createdAt: '2026-12-20T10:00:00.000Z' })).toBe(false)
  })
})
