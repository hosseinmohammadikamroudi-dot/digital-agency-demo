export const STORAGE_KEYS = {
  theme: 'agency-theme',
  orders: 'agency-demo-orders',
  estimates: 'agency-demo-estimates',
  customerProfile: 'agency-demo-customer-profile',
  notificationsRead: 'agency-demo-notifications-read',
  adminServices: 'agency-admin-services',
  adminQuestions: 'agency-admin-questions',
  adminArticles: 'agency-admin-articles',
  adminRoles: 'agency-admin-roles',
} as const

/** All browser-stored demo data that the "clear demo data" action removes. Theme preference is kept. */
export const DEMO_DATA_KEYS = [
  STORAGE_KEYS.orders,
  STORAGE_KEYS.estimates,
  STORAGE_KEYS.customerProfile,
  STORAGE_KEYS.notificationsRead,
  STORAGE_KEYS.adminServices,
  STORAGE_KEYS.adminQuestions,
  STORAGE_KEYS.adminArticles,
  STORAGE_KEYS.adminRoles,
] as const

export function clearDemoData(): void {
  for (const key of DEMO_DATA_KEYS) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* storage is optional */
    }
  }
}
