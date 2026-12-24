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
    REALTIME_ENABLED: booleanFromEnv(true),
    SSE_HEARTBEAT_SECONDS: z.coerce.number().int().min(5).max(120).default(20),
    SSE_MAX_CONNECTIONS_PER_USER: z.coerce.number().int().min(1).max(50).default(5),
    SEO_INDEXING_ENABLED: booleanFromEnv(true),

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

    SELLER_NAME: z.string().default('استودیو دیجیتال'),
    SELLER_LEGAL_NAME: z.string().default('استودیو دیجیتال'),
    SELLER_NATIONAL_ID: optionalString,
    SELLER_ECONOMIC_CODE: optionalString,
    SELLER_PHONE: optionalString,
    SELLER_EMAIL: optionalString,
    SELLER_WEBSITE: optionalString,
    SELLER_ADDRESS: z.string().default('تهران، ایران'),
    SELLER_POSTAL_CODE: optionalString,

    INVOICE_TAX_RATE: z.coerce.number().min(0).max(100).default(10),
    INVOICE_DUE_DAYS: z.coerce.number().int().min(0).max(365).default(7),
    INVOICE_NUMBER_PREFIX: z.string().trim().min(2).max(12).default('INV'),

    PDF_RENDERER: z.enum(['auto', 'chromium', 'none']).default('auto'),
    PDF_CHROMIUM_PATH: optionalString,
    PDF_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(30_000),
    DOCUMENT_JOB_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(5),
    DOCUMENT_JOB_POLL_MS: z.coerce.number().int().min(500).max(60_000).default(2000),
    DOCUMENT_JOB_BACKOFF_SECONDS: z.coerce.number().int().min(1).max(3600).default(30),

    OTP_IP_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(200).default(20),
    UPLOAD_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(200).default(20),
    VERIFY_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(500).default(60),

    MOADIAN_ENABLED: booleanFromEnv(false),
    SIGNATURE_AUTHORITY_ENABLED: booleanFromEnv(false),

    AI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
    AI_MODEL: optionalString,
    AI_API_KEY: optionalString,
    AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(20_000),
    AI_MAX_TOKENS: z.coerce.number().int().min(64).max(4000).default(700),
    AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.3),
    AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(200).default(20),
    AI_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(60).max(86_400).default(3600),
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
    if ((value.AI_API_KEY && !value.AI_MODEL) || (!value.AI_API_KEY && value.AI_MODEL)) {
      ctx.addIssue({
        code: 'custom',
        path: [value.AI_API_KEY ? 'AI_MODEL' : 'AI_API_KEY'],
        message: 'AI_API_KEY and AI_MODEL must be configured together',
      })
    }
    if (value.NODE_ENV === 'production' && value.CORS_ORIGIN.includes('*')) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGIN'],
        message: 'CORS_ORIGIN wildcard is not allowed in production',
      })
    }
    if (
      value.NODE_ENV === 'production' &&
      (value.S3_ACCESS_KEY === 'agency_minio' || value.S3_SECRET_KEY === 'agency_minio_secret')
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['S3_ACCESS_KEY'],
        message: 'Default MinIO credentials are not allowed in production',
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
