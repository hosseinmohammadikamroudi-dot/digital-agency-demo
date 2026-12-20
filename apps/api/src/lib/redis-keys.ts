export function createRedisKeys(prefix: string) {
  return {
    otpCode: (phone: string) => `${prefix}otp:code:${phone}`,
    otpCooldown: (phone: string) => `${prefix}otp:cooldown:${phone}`,
    otpRate: (phone: string) => `${prefix}otp:rate:${phone}`,
    rateLimit: `${prefix}rate-limit:`,
  }
}

export type RedisKeys = ReturnType<typeof createRedisKeys>
