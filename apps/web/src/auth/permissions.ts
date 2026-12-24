import { PERMISSIONS, type Permission } from '@agency/shared'

export type PermissionUser = {
  roleId: string
  permissions: readonly string[]
}

const ADMIN_HOME_ROUTES: readonly { href: string; permission: Permission }[] = [
  { href: '/admin', permission: 'dashboard' },
  { href: '/admin/orders', permission: 'orders' },
  { href: '/admin/customers', permission: 'customers' },
  { href: '/admin/projects', permission: 'projects' },
  { href: '/admin/contracts', permission: 'contracts' },
  { href: '/admin/invoices', permission: 'invoices' },
  { href: '/admin/refunds', permission: 'refunds' },
  { href: '/admin/services', permission: 'services' },
  { href: '/admin/pricing', permission: 'pricing' },
  { href: '/admin/wizard', permission: 'wizard' },
  { href: '/admin/content', permission: 'content' },
  { href: '/admin/reports', permission: 'reports' },
  { href: '/admin/roles', permission: 'roles' },
  { href: '/admin/users', permission: 'users' },
  { href: '/admin/settings', permission: 'settings' },
]

export function hasPermission(user: PermissionUser | null | undefined, permission: Permission): boolean {
  if (!user) return false
  if (user.roleId === 'super-admin') return true
  return user.permissions.includes(permission)
}

export function isAdminUser(user: PermissionUser | null | undefined): boolean {
  if (!user) return false
  if (user.roleId === 'super-admin') return true
  return user.permissions.some((permission) => (PERMISSIONS as readonly string[]).includes(permission))
}

export function homePathForUser(user: PermissionUser | null | undefined): string {
  if (!isAdminUser(user)) return '/account'
  return ADMIN_HOME_ROUTES.find((route) => hasPermission(user, route.permission))?.href ?? '/admin'
}
