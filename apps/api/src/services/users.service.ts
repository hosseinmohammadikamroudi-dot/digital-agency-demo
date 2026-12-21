import { PERMISSIONS, type AdminUserUpdateInput, type AdminUsersQuery, type Permission } from '@agency/shared'
import { and, count, desc, eq, ilike, ne, or, type SQL } from 'drizzle-orm'
import type { z } from 'zod'
import type { adminUserSchema } from '@agency/shared'
import type { Database } from '../db/client'
import { rolePermissions, roles, sessions, users, type UserRow } from '../db/schema'
import { BadRequestError, NotFoundError } from '../lib/errors'
import type { AuthContext } from './auth.service'

export type AdminUserDto = z.infer<typeof adminUserSchema>

const VALID_PERMISSIONS = new Set<string>(PERMISSIONS)

function normalizePermissions(permissions: readonly string[]): Permission[] {
  return [...new Set(permissions)].filter((permission): permission is Permission => VALID_PERMISSIONS.has(permission))
}

async function loadPermissionsByRole(db: Database, roleIds: string[]): Promise<Map<string, Permission[]>> {
  const map = new Map<string, Permission[]>()
  if (roleIds.length === 0) return map
  const rows = await db
    .select()
    .from(rolePermissions)
    .where(
      roleIds.length === 1
        ? eq(rolePermissions.roleId, roleIds[0])
        : or(...roleIds.map((roleId) => eq(rolePermissions.roleId, roleId))),
    )
  for (const row of rows) {
    if (!VALID_PERMISSIONS.has(row.permission)) continue
    const list = map.get(row.roleId) ?? []
    list.push(row.permission as Permission)
    map.set(row.roleId, list)
  }
  return map
}

function toAdminUserDto(row: UserRow, roleLabel: string, permissions: Permission[]): AdminUserDto {
  return {
    id: row.id,
    phone: row.phone,
    fullName: row.fullName,
    email: row.email,
    roleId: row.roleId,
    roleLabel,
    permissions,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
  }
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

export async function listAdminUsers(
  db: Database,
  query: AdminUsersQuery,
): Promise<{ items: AdminUserDto[]; total: number; page: number; pageSize: number }> {
  const conditions: SQL[] = []
  if (query.query) {
    const pattern = `%${escapeLike(query.query)}%`
    const search = or(ilike(users.phone, pattern), ilike(users.fullName, pattern), ilike(users.email, pattern))
    if (search) conditions.push(search)
  }
  if (query.role) conditions.push(eq(users.roleId, query.role))
  if (query.active !== undefined) conditions.push(eq(users.isActive, query.active))
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRow] = await db.select({ value: count() }).from(users).where(whereClause)
  const rows = await db
    .select({ user: users, roleLabel: roles.label })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(whereClause)
    .orderBy(desc(users.createdAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize)

  const permissionMap = await loadPermissionsByRole(db, [...new Set(rows.map((row) => row.user.roleId))])
  return {
    items: rows.map((row) =>
      toAdminUserDto(
        row.user,
        row.roleLabel,
        row.user.roleId === 'super-admin' ? [...PERMISSIONS] : (permissionMap.get(row.user.roleId) ?? []),
      ),
    ),
    total: Number(countRow?.value ?? 0),
    page: query.page,
    pageSize: query.pageSize,
  }
}

export async function updateAdminUser(
  db: Database,
  actor: AuthContext,
  id: string,
  input: AdminUserUpdateInput,
): Promise<AdminUserDto> {
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!target) {
    throw new NotFoundError('کاربر موردنظر پیدا نشد.')
  }

  if (input.roleId !== undefined && input.roleId !== target.roleId) {
    if (target.id === actor.user.id) {
      throw new BadRequestError('cannot_change_own_role', 'نمی‌توانید نقش حساب کاربری خود را تغییر دهید.')
    }
    const [role] = await db.select({ id: roles.id }).from(roles).where(eq(roles.id, input.roleId)).limit(1)
    if (!role) {
      throw new BadRequestError('role_not_found', 'نقش انتخاب‌شده پیدا نشد.')
    }
  }

  if (input.isActive === false && target.id === actor.user.id) {
    throw new BadRequestError('cannot_deactivate_self', 'نمی‌توانید حساب کاربری خود را غیرفعال کنید.')
  }

  const nextRoleId = input.roleId ?? target.roleId
  const leavesSuperAdmin = target.roleId === 'super-admin' && (nextRoleId !== 'super-admin' || input.isActive === false)
  if (leavesSuperAdmin) {
    const [remaining] = await db
      .select({ value: count() })
      .from(users)
      .where(and(eq(users.roleId, 'super-admin'), eq(users.isActive, true), ne(users.id, target.id)))
    if (Number(remaining?.value ?? 0) === 0) {
      throw new BadRequestError('last_super_admin', 'حداقل یک حساب مدیر کل فعال باید در سامانه باقی بماند.')
    }
  }

  const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() }
  if (input.roleId !== undefined) updates.roleId = input.roleId
  if (input.isActive !== undefined) updates.isActive = input.isActive
  if (input.fullName !== undefined) {
    const trimmed = input.fullName === null ? '' : input.fullName.trim()
    updates.fullName = trimmed === '' ? null : trimmed
  }

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx.update(users).set(updates).where(eq(users.id, id)).returning()
    if (input.isActive === false) {
      await tx.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, id))
    }
    return row
  })

  const [roleRow] = await db.select().from(roles).where(eq(roles.id, updated.roleId)).limit(1)
  const permissionRows =
    updated.roleId === 'super-admin'
      ? []
      : await db.select().from(rolePermissions).where(eq(rolePermissions.roleId, updated.roleId))

  return toAdminUserDto(
    updated,
    roleRow?.label ?? updated.roleId,
    updated.roleId === 'super-admin'
      ? [...PERMISSIONS]
      : normalizePermissions(permissionRows.map((permission) => permission.permission)),
  )
}
