import { PERMISSIONS, type Permission } from '@agency/shared'
import { eq } from 'drizzle-orm'
import type { z } from 'zod'
import { rolePermissions, sessions, users, type UserRow } from '../db/schema'
import { generateOtpCode, generateSessionToken, hashOtpCode, hashSessionToken, safeCompareHex } from '../lib/crypto'
import { BadRequestError, ForbiddenError, NotFoundError, TooManyRequestsError, UnauthorizedError } from '../lib/errors'
import type { AppDeps } from './context'
import type { otpVerifyResponseSchema, userSchema } from '@agency/shared'

export type UserDto = z.infer<typeof userSchema>
export type OtpVerifyResult = z.infer<typeof otpVerifyResponseSchema>

export type AuthContext = {
  user: UserDto & { isActive: boolean }
  sessionId: string
  tokenHash: string
}

export type RequestMeta = {
  ip?: string
  userAgent?: string
}

type StoredOtp = {
  codeHash: string
  attempts: number
}

async function loadPermissions(deps: AppDeps, roleId: string): Promise<string[]> {
  if (roleId === 'super-admin') return [...PERMISSIONS]
  const rows = await deps.db
    .select({ permission: rolePermissions.permission })
    .from(rolePermissions)
    .where(eq(rolePermissions.roleId, roleId))
  return rows.map((row) => row.permission)
}

function toUserDto(row: UserRow, permissions: string[]): UserDto {
  return {
    id: row.id,
    phone: row.phone,
    fullName: row.fullName,
    email: row.email,
    companyName: row.companyName,
    nationalId: row.nationalId,
    economicCode: row.economicCode,
    billingAddress: row.billingAddress,
    billingPostalCode: row.billingPostalCode,
    roleId: row.roleId,
    permissions,
    createdAt: row.createdAt.toISOString(),
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
  }
}

function parseStoredOtp(raw: string): StoredOtp | null {
  try {
    const parsed = JSON.parse(raw) as Partial<StoredOtp>
    if (typeof parsed.codeHash !== 'string' || typeof parsed.attempts !== 'number') return null
    return { codeHash: parsed.codeHash, attempts: parsed.attempts }
  } catch {
    return null
  }
}

export type OtpRequestResult = {
  ok: true
  expiresInSeconds: number
  resendAfterSeconds: number
  devCode?: string
}

export async function requestOtp(deps: AppDeps, phone: string): Promise<OtpRequestResult> {
  const { config, redis, keys } = deps
  const cooldownKey = keys.otpCooldown(phone)
  const existingCooldown = await redis.ttl(cooldownKey)
  if (existingCooldown > 0) {
    throw new TooManyRequestsError('otp_cooldown', 'کد تأیید قبلاً ارسال شده است. لطفاً کمی صبر کنید.', {
      retryAfterSeconds: existingCooldown,
    })
  }

  const rateKey = keys.otpRate(phone)
  const requestCount = await redis.incr(rateKey)
  if (requestCount === 1) {
    await redis.expire(rateKey, config.OTP_RATE_LIMIT_WINDOW_SECONDS)
  }
  if (requestCount > config.OTP_RATE_LIMIT_MAX) {
    const resetIn = await redis.ttl(rateKey)
    throw new TooManyRequestsError(
      'otp_rate_limited',
      'تعداد درخواست‌های کد تأیید بیش از حد مجاز است. لطفاً بعداً تلاش کنید.',
      { retryAfterSeconds: Math.max(resetIn, 0) },
    )
  }

  const cooldownResult = await redis.set(cooldownKey, '1', 'EX', config.OTP_RESEND_COOLDOWN_SECONDS, 'NX')
  if (cooldownResult !== 'OK') {
    const ttl = await redis.ttl(cooldownKey)
    throw new TooManyRequestsError('otp_cooldown', 'کد تأیید قبلاً ارسال شده است. لطفاً کمی صبر کنید.', {
      retryAfterSeconds: Math.max(ttl, 0),
    })
  }

  const code = generateOtpCode()
  const codeKey = keys.otpCode(phone)
  const stored: StoredOtp = { codeHash: hashOtpCode(phone, code), attempts: 0 }
  await redis.set(codeKey, JSON.stringify(stored), 'EX', config.OTP_TTL_SECONDS)

  const minutes = Math.max(1, Math.round(config.OTP_TTL_SECONDS / 60))
  try {
    await deps.sms.sendOtp({
      phone,
      code,
      text: `کد تأیید ورود شما: ${code}\nاین کد تا ${minutes} دقیقه معتبر است.`,
      ttlSeconds: config.OTP_TTL_SECONDS,
    })
  } catch (error) {
    await redis.del(codeKey, cooldownKey)
    throw error
  }

  return {
    ok: true,
    expiresInSeconds: config.OTP_TTL_SECONDS,
    resendAfterSeconds: config.OTP_RESEND_COOLDOWN_SECONDS,
    ...(config.EXPOSE_OTP_IN_DEV ? { devCode: code } : {}),
  }
}

export async function verifyOtp(
  deps: AppDeps,
  input: { phone: string; code: string },
  meta: RequestMeta = {},
): Promise<OtpVerifyResult> {
  const { config, redis, keys, db } = deps
  const codeKey = keys.otpCode(input.phone)
  const raw = await redis.get(codeKey)
  const stored = raw ? parseStoredOtp(raw) : null
  if (!stored) {
    throw new BadRequestError('otp_expired', 'کد تأیید منقضی شده است. لطفاً کد جدید دریافت کنید.')
  }

  if (stored.attempts >= config.OTP_MAX_ATTEMPTS) {
    await redis.del(codeKey)
    throw new TooManyRequestsError(
      'otp_too_many_attempts',
      'تعداد تلاش‌های نادرست بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.',
    )
  }

  const providedHash = hashOtpCode(input.phone, input.code)
  if (!safeCompareHex(providedHash, stored.codeHash)) {
    const attempts = stored.attempts + 1
    if (attempts >= config.OTP_MAX_ATTEMPTS) {
      await redis.del(codeKey)
      throw new TooManyRequestsError(
        'otp_too_many_attempts',
        'تعداد تلاش‌های نادرست بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.',
      )
    }
    const ttl = await redis.ttl(codeKey)
    await redis.set(codeKey, JSON.stringify({ ...stored, attempts }), 'EX', Math.max(ttl, 1))
    throw new BadRequestError('otp_invalid', 'کد تأیید نادرست است.', {
      remainingAttempts: config.OTP_MAX_ATTEMPTS - attempts,
    })
  }

  await redis.del(codeKey, keys.otpCooldown(input.phone))

  const now = new Date()
  const [user] = await db
    .insert(users)
    .values({ phone: input.phone, lastLoginAt: now })
    .onConflictDoUpdate({
      target: users.phone,
      set: { lastLoginAt: now, updatedAt: now },
    })
    .returning()

  if (!user.isActive) {
    throw new ForbiddenError('حساب کاربری شما غیرفعال شده است.')
  }

  const token = generateSessionToken()
  const tokenHash = hashSessionToken(token)
  const expiresAt = new Date(now.getTime() + config.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000)
  await db.insert(sessions).values({
    userId: user.id,
    tokenHash,
    expiresAt,
    ip: meta.ip ?? null,
    userAgent: meta.userAgent ?? null,
  })

  const permissions = await loadPermissions(deps, user.roleId)
  return {
    token,
    expiresAt: expiresAt.toISOString(),
    user: toUserDto(user, permissions),
  }
}

export async function authenticate(deps: AppDeps, token: string | undefined): Promise<AuthContext> {
  if (!token) {
    throw new UnauthorizedError()
  }
  const tokenHash = hashSessionToken(token)
  const rows = await deps.db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1)
  const row = rows[0]
  if (!row) {
    throw new UnauthorizedError('نشست شما معتبر نیست. لطفاً دوباره وارد شوید.')
  }
  if (row.session.revokedAt) {
    throw new UnauthorizedError('نشست شما پایان یافته است. لطفاً دوباره وارد شوید.')
  }
  if (row.session.expiresAt.getTime() <= Date.now()) {
    throw new UnauthorizedError('نشست شما منقضی شده است. لطفاً دوباره وارد شوید.')
  }
  if (!row.user.isActive) {
    throw new ForbiddenError('حساب کاربری شما غیرفعال شده است.')
  }
  const permissions = await loadPermissions(deps, row.user.roleId)
  return {
    user: { ...toUserDto(row.user, permissions), isActive: row.user.isActive },
    sessionId: row.session.id,
    tokenHash,
  }
}

export async function logout(deps: AppDeps, auth: AuthContext): Promise<void> {
  await deps.db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, auth.sessionId))
}

export function getUser(auth: AuthContext): UserDto {
  const {
    id,
    phone,
    fullName,
    email,
    companyName,
    nationalId,
    economicCode,
    billingAddress,
    billingPostalCode,
    roleId,
    permissions,
    createdAt,
    lastLoginAt,
  } = auth.user
  return {
    id,
    phone,
    fullName,
    email,
    companyName,
    nationalId,
    economicCode,
    billingAddress,
    billingPostalCode,
    roleId,
    permissions,
    createdAt,
    lastLoginAt,
  }
}

type ProfileInput = {
  fullName?: string | null
  email?: string | null
  companyName?: string | null
  nationalId?: string | null
  economicCode?: string | null
  billingAddress?: string | null
  billingPostalCode?: string | null
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export async function updateProfile(deps: AppDeps, auth: AuthContext, input: ProfileInput): Promise<UserDto> {
  const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() }
  if (input.fullName !== undefined) updates.fullName = normalizeOptionalText(input.fullName)
  if (input.email !== undefined) updates.email = normalizeOptionalText(input.email)
  if (input.companyName !== undefined) updates.companyName = normalizeOptionalText(input.companyName)
  if (input.nationalId !== undefined) updates.nationalId = normalizeOptionalText(input.nationalId)
  if (input.economicCode !== undefined) updates.economicCode = normalizeOptionalText(input.economicCode)
  if (input.billingAddress !== undefined) updates.billingAddress = normalizeOptionalText(input.billingAddress)
  if (input.billingPostalCode !== undefined) updates.billingPostalCode = normalizeOptionalText(input.billingPostalCode)

  const [updated] = await deps.db.update(users).set(updates).where(eq(users.id, auth.user.id)).returning()
  if (!updated) {
    throw new NotFoundError('کاربر پیدا نشد.')
  }
  return toUserDto(updated, auth.user.permissions)
}

export function hasPermission(auth: AuthContext, permission: Permission | string): boolean {
  if (auth.user.roleId === 'super-admin') return true
  return auth.user.permissions.includes(permission)
}

export function allPermissions(): readonly Permission[] {
  return PERMISSIONS
}
