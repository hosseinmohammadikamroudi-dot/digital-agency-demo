import {
  PERMISSIONS,
  ROLE_DEFINITIONS,
  type Permission,
  type Role,
  type RoleCreateInput,
  type RoleUpdateInput,
} from '@agency/shared'
import { count, eq, inArray } from 'drizzle-orm'
import type { Database } from '../db/client'
import { rolePermissions, roles, users } from '../db/schema'
import { BadRequestError, ConflictError, NotFoundError } from '../lib/errors'

const SYSTEM_ROLE_IDS = new Set(ROLE_DEFINITIONS.map((role) => role.id))
const VALID_PERMISSIONS = new Set<string>(PERMISSIONS)

function normalizePermissions(permissions: readonly string[]): Permission[] {
  const input = new Set(permissions)
  return PERMISSIONS.filter((permission) => input.has(permission))
}

function isSuperAdminPermissions(permissions: readonly Permission[]): boolean {
  const set = new Set(permissions)
  return PERMISSIONS.every((permission) => set.has(permission))
}

async function loadRolePermissionsMap(db: Database): Promise<Map<string, Permission[]>> {
  const rows = await db.select().from(rolePermissions)
  const map = new Map<string, Permission[]>()
  for (const row of rows) {
    if (!VALID_PERMISSIONS.has(row.permission)) continue
    const list = map.get(row.roleId) ?? []
    list.push(row.permission as Permission)
    map.set(row.roleId, list)
  }
  return map
}

export async function listRoles(db: Database): Promise<Role[]> {
  const [roleRows, permissionMap, userCounts] = await Promise.all([
    db.select().from(roles),
    loadRolePermissionsMap(db),
    db.select({ roleId: users.roleId, value: count() }).from(users).groupBy(users.roleId),
  ])
  const counts = new Map(userCounts.map((row) => [row.roleId, Number(row.value)]))
  const systemOrder = new Map(ROLE_DEFINITIONS.map((role, index) => [role.id, index]))

  return roleRows
    .map((row) => ({
      id: row.id,
      label: row.label,
      description: row.description,
      permissions: row.id === 'super-admin' ? [...PERMISSIONS] : normalizePermissions(permissionMap.get(row.id) ?? []),
      userCount: counts.get(row.id) ?? 0,
      system: SYSTEM_ROLE_IDS.has(row.id),
    }))
    .sort((a, b) => {
      const aOrder = systemOrder.get(a.id)
      const bOrder = systemOrder.get(b.id)
      if (aOrder !== undefined && bOrder !== undefined) return aOrder - bOrder
      if (aOrder !== undefined) return -1
      if (bOrder !== undefined) return 1
      return a.label.localeCompare(b.label, 'fa')
    })
}

async function getRoleById(db: Database, id: string): Promise<Role | null> {
  const [row] = await db.select().from(roles).where(eq(roles.id, id)).limit(1)
  if (!row) return null
  const [permissionRows, countRows] = await Promise.all([
    db.select().from(rolePermissions).where(eq(rolePermissions.roleId, id)),
    db.select({ value: count() }).from(users).where(eq(users.roleId, id)),
  ])
  return {
    id: row.id,
    label: row.label,
    description: row.description,
    permissions:
      row.id === 'super-admin'
        ? [...PERMISSIONS]
        : normalizePermissions(permissionRows.map((permission) => permission.permission)),
    userCount: Number(countRows[0]?.value ?? 0),
    system: SYSTEM_ROLE_IDS.has(row.id),
  }
}

export async function createRole(db: Database, input: RoleCreateInput): Promise<Role> {
  const [existing] = await db.select({ id: roles.id }).from(roles).where(eq(roles.id, input.id)).limit(1)
  if (existing) {
    throw new ConflictError('role_exists', 'نقشی با این شناسه قبلاً ثبت شده است.')
  }
  const permissions = normalizePermissions(input.permissions)
  const now = new Date()

  await db.transaction(async (tx) => {
    await tx.insert(roles).values({
      id: input.id,
      label: input.label,
      description: input.description,
      createdAt: now,
      updatedAt: now,
    })
    if (permissions.length > 0) {
      await tx.insert(rolePermissions).values(permissions.map((permission) => ({ roleId: input.id, permission })))
    }
  })

  const created = await getRoleById(db, input.id)
  if (!created) throw new NotFoundError('نقش موردنظر پیدا نشد.')
  return created
}

export async function updateRole(db: Database, id: string, input: RoleUpdateInput): Promise<Role> {
  const [existing] = await db.select().from(roles).where(eq(roles.id, id)).limit(1)
  if (!existing) {
    throw new NotFoundError('نقش موردنظر پیدا نشد.')
  }

  let permissions: Permission[] | undefined
  if (input.permissions !== undefined) {
    permissions = normalizePermissions(input.permissions)
    if (id === 'super-admin' && !isSuperAdminPermissions(permissions)) {
      throw new BadRequestError('super_admin_permissions_locked', 'دسترسی‌های نقش مدیر کل قابل محدود کردن نیست.')
    }
  }

  const updates: Partial<typeof roles.$inferInsert> = { updatedAt: new Date() }
  if (input.label !== undefined) updates.label = input.label
  if (input.description !== undefined) updates.description = input.description

  await db.transaction(async (tx) => {
    await tx.update(roles).set(updates).where(eq(roles.id, id))
    if (permissions !== undefined) {
      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, id))
      if (permissions.length > 0) {
        await tx.insert(rolePermissions).values(permissions.map((permission) => ({ roleId: id, permission })))
      }
    }
  })

  const updated = await getRoleById(db, id)
  if (!updated) throw new NotFoundError('نقش موردنظر پیدا نشد.')
  return updated
}

export async function deleteRole(db: Database, id: string): Promise<void> {
  const [existing] = await db.select({ id: roles.id }).from(roles).where(eq(roles.id, id)).limit(1)
  if (!existing) {
    throw new NotFoundError('نقش موردنظر پیدا نشد.')
  }
  if (SYSTEM_ROLE_IDS.has(id)) {
    throw new BadRequestError('role_system_locked', 'نقش‌های پیش‌فرض سامانه قابل حذف نیستند.')
  }

  const [countRow] = await db.select({ value: count() }).from(users).where(eq(users.roleId, id))
  if (Number(countRow?.value ?? 0) > 0) {
    throw new ConflictError('role_in_use', 'این نقش به کاربران اختصاص داده شده است و قابل حذف نیست.')
  }

  await db.delete(roles).where(inArray(roles.id, [id]))
}
