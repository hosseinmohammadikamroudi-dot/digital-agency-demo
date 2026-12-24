import { describe, expect, it, vi } from 'vitest'
import { LEGACY_DEMO_KEYS, LOCAL_BROWSER_DATA_KEYS, STORAGE_KEYS, clearLocalBrowserData } from './storageKeys'

describe('storage keys', () => {
  it('clears legacy demo keys and legacy local notification state while keeping the theme', () => {
    expect(LOCAL_BROWSER_DATA_KEYS).toContain(STORAGE_KEYS.notificationsRead)
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-demo-notifications-read')
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-demo-orders')
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-demo-estimates')
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-admin-services')
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-admin-questions')
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-admin-articles')
    expect(LOCAL_BROWSER_DATA_KEYS).toContain('agency-admin-roles')
    expect(LEGACY_DEMO_KEYS).toHaveLength(8)
    expect(LOCAL_BROWSER_DATA_KEYS).toHaveLength(9)
    expect(LOCAL_BROWSER_DATA_KEYS).not.toContain(STORAGE_KEYS.theme)
  })

  it('removes only local browser data keys and keeps the theme preference', () => {
    const removeItem = vi.fn()
    vi.stubGlobal('window', { localStorage: { removeItem } })
    clearLocalBrowserData()
    expect(removeItem).toHaveBeenCalledTimes(LOCAL_BROWSER_DATA_KEYS.length)
    const removed = removeItem.mock.calls.map((call) => call[0])
    expect(removed).not.toContain(STORAGE_KEYS.theme)
    expect(removed).toContain(STORAGE_KEYS.notificationsRead)
    vi.unstubAllGlobals()
  })
})
