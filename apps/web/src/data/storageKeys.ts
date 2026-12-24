export const STORAGE_KEYS = {
  theme: 'agency-theme',
  /** Legacy local read-state key from before server notifications; kept only for cleanup. */
  notificationsRead: 'agency-notifications-read',
} as const

/** Browser-only keys from the earlier demo phases. Real data now lives on the API. */
export const LEGACY_DEMO_KEYS = [
  'agency-demo-orders',
  'agency-demo-estimates',
  'agency-demo-customer-profile',
  'agency-demo-notifications-read',
  'agency-admin-services',
  'agency-admin-questions',
  'agency-admin-articles',
  'agency-admin-roles',
] as const

/** Local browser data that the settings cleanup action removes. The theme preference is kept. */
export const LOCAL_BROWSER_DATA_KEYS = [STORAGE_KEYS.notificationsRead, ...LEGACY_DEMO_KEYS] as const

export function clearLocalBrowserData(): void {
  for (const key of LOCAL_BROWSER_DATA_KEYS) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* storage is optional */
    }
  }
}
