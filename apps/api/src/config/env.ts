import 'dotenv/config'
import { z } from 'zod'

const booleanFromEnv = (defaultValue: boolean) =>
  z.preprocess((value) => {
    if (value === undefined || value === '') return defaultValue
    if (typeof value === 'boolean') return value
    return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase())
  }, z.boolean())

const optionalString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().optional(),
)

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('0.0.0.0'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

    DATABASE_URL: z.string().min(1).default('postgres://agency:agency_dev@localhost:5432/agency'),
    REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
    REDIS_PREFIX: z.string().default('agency:'),

    CORS_ORIGIN: z
      .string()
      .default('http://localhost:5173')
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    PUBLIC_WEB_URL: z.string().url().default('http://localhost:5173'),
    PUBLIC_API_URL: z.string().url().default('http://localhost:4000'),
    API_PREFIX: z.string().default('/api/v1'),
    ENABLE_DOCS: booleanFromEnv(true),
    TRUST_PROXY: booleanFromEnv(false),
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),

    OTP_TTL_SECONDS: z.coerce.number().int().min(30).max(600).default(120),
    OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(10).max(300).default(60),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
    OTP_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(100).default(5),
    OTP_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(60).max(86_400).default(3600),
    EXPOSE_OTP_IN_DEV: booleanFromEnv(false),

    SMS_PROVIDER: z.enum(['mock', 'kavenegar', 'farapayamak']).default('mock'),
    KAVENEGAR_API_KEY: optionalString,
    KAVENEGAR_SENDER: optionalString,
    FARAPAYAMAK_USERNAME: optionalString,
    FARAPAYAMAK_PASSWORD: optionalString,
    FARAPAYAMAK_FROM: optionalString,

    S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
    S3_REGION: z.string().default('us-east-1'),
    S3_ACCESS_KEY: z.string().default('agency_minio'),
    S3_SECRET_KEY: z.string().default('agency_minio_secret'),
    S3_BUCKET: z.string().default('agency-files'),
    S3_FORCE_PATH_STYLE: booleanFromEnv(true),
    S3_PUBLIC_URL: optionalString,

    ZARINPAL_MERCHANT_ID: optionalString,
    ZARINPAL_SANDBOX: booleanFromEnv(false),
    IDPAY_MERCHANT_ID: optionalString,
    IDPAY_SANDBOX: booleanFromEnv(false),
    SEED_ADMIN_PHONE: optionalString,
  })
  .superRefine((value, ctx) => {
    if (value.SMS_PROVIDER === 'kavenegar' && !value.KAVENEGAR_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['KAVENEGAR_API_KEY'],
        message: 'KAVENEGAR_API_KEY is required when SMS_PROVIDER=kavenegar',
      })
    }
    if (value.SMS_PROVIDER === 'farapayamak') {
      for (const key of ['FARAPAYAMAK_USERNAME', 'FARAPAYAMAK_PASSWORD', 'FARAPAYAMAK_FROM'] as const) {
        if (!value[key]) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `${key} is required when SMS_PROVIDER=farapayamak`,
          })
        }
      }
    }
    if (value.NODE_ENV === 'production' && value.SMS_PROVIDER === 'mock') {
      ctx.addIssue({
        code: 'custom',
        path: ['SMS_PROVIDER'],
        message: 'SMS_PROVIDER=mock is not allowed in production',
      })
    }
    if (value.NODE_ENV === 'production' && value.EXPOSE_OTP_IN_DEV) {
      ctx.addIssue({
        code: 'custom',
        path: ['EXPOSE_OTP_IN_DEV'],
        message: 'EXPOSE_OTP_IN_DEV must be false in production',
      })
    }
  })

export type AppConfig = z.infer<typeof envSchema>

export function loadConfig(source: Record<string, string | undefined> = process.env): AppConfig {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment configuration:\n${details}`)
  }
  return result.data
}
