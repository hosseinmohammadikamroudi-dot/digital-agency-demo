export function createRedisKeys(prefix: string) {
  return {
    otpCode: (phone: string) => `${prefix}otp:code:${phone}`,
    otpCooldown: (phone: string) => `${prefix}otp:cooldown:${phone}`,
    otpRate: (phone: string) => `${prefix}otp:rate:${phone}`,
    contractSignOtp: (contractId: string, userId: string) => `${prefix}contract-sign:code:${contractId}:${userId}`,
    contractSignCooldown: (contractId: string, userId: string) =>
      `${prefix}contract-sign:cooldown:${contractId}:${userId}`,
    assistantRate: (userId: string) => `${prefix}assistant:rate:${userId}`,
    rateLimit: `${prefix}rate-limit:`,
  }
}

export type RedisKeys = ReturnType<typeof createRedisKeys>
