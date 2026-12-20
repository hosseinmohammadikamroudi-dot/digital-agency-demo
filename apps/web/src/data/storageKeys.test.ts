import { describe, expect, it, vi } from 'vitest'
import { DEMO_DATA_KEYS, STORAGE_KEYS, clearDemoData } from './storageKeys'

describe('storage keys', () => {
  it('clears every demo data key including profile and notifications', () => {
    expect(DEMO_DATA_KEYS).toContain('agency-demo-customer-profile')
    expect(DEMO_DATA_KEYS).toContain('agency-demo-notifications-read')
    expect(DEMO_DATA_KEYS).toContain('agency-admin-articles')
    expect(DEMO_DATA_KEYS).toContain('agency-demo-orders')
    expect(DEMO_DATA_KEYS).toContain('agency-demo-estimates')
    expect(DEMO_DATA_KEYS).toContain('agency-admin-services')
    expect(DEMO_DATA_KEYS).toContain('agency-admin-questions')
    expect(DEMO_DATA_KEYS).toContain('agency-admin-roles')
    expect(DEMO_DATA_KEYS).toHaveLength(8)
    expect(DEMO_DATA_KEYS).not.toContain(STORAGE_KEYS.theme)
  })

  it('removes only demo data keys and keeps the theme preference', () => {
    const removeItem = vi.fn()
    vi.stubGlobal('window', { localStorage: { removeItem } })
    clearDemoData()
    expect(removeItem).toHaveBeenCalledTimes(DEMO_DATA_KEYS.length)
    const removed = removeItem.mock.calls.map((call) => call[0])
    expect(removed).not.toContain(STORAGE_KEYS.theme)
    expect(removed).toContain(STORAGE_KEYS.customerProfile)
    expect(removed).toContain(STORAGE_KEYS.notificationsRead)
    vi.unstubAllGlobals()
  })
})
