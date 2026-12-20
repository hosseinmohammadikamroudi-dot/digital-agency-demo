import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

export function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0')
}

export function hashOtpCode(phone: string, code: string): string {
  return createHash('sha256').update(`${phone}:${code}`).digest('hex')
}

export function safeCompareHex(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, 'hex')
  const bufferB = Buffer.from(b, 'hex')
  if (bufferA.length === 0 || bufferA.length !== bufferB.length) return false
  return timingSafeEqual(bufferA, bufferB)
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generatePublicCode(prefix: string): string {
  return `${prefix}-${randomBytes(3).toString('hex').toUpperCase()}`
}

export function generateStorageKey(orderId: string | undefined, fileName: string): string {
  const extensionMatch = /\.([a-zA-Z0-9]{1,10})$/.exec(fileName)
  const extension = extensionMatch ? `.${extensionMatch[1].toLowerCase()}` : ''
  const scope = orderId ? `orders/${orderId}` : 'general'
  return `${scope}/${randomBytes(16).toString('hex')}${extension}`
}
