import { defineConfig } from 'vitest/config'

const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? 'postgres://agency:agency_dev@localhost:5432/agency_test'
const testRedisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/1'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globalSetup: ['./src/test/global-setup.ts'],
    fileParallelism: false,
    hookTimeout: 30_000,
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: testDatabaseUrl,
      REDIS_URL: testRedisUrl,
      REDIS_PREFIX: 'agency-test:',
      API_PREFIX: '/api/v1',
      PUBLIC_WEB_URL: 'http://localhost:5173',
      PUBLIC_API_URL: 'http://localhost:4000',
      CORS_ORIGIN: 'http://localhost:5173',
      ENABLE_DOCS: 'true',
      TRUST_PROXY: 'false',
      SESSION_TTL_DAYS: '30',
      OTP_TTL_SECONDS: '120',
      OTP_RESEND_COOLDOWN_SECONDS: '60',
      OTP_MAX_ATTEMPTS: '5',
      OTP_RATE_LIMIT_MAX: '5',
      OTP_RATE_LIMIT_WINDOW_SECONDS: '3600',
      EXPOSE_OTP_IN_DEV: 'true',
      SMS_PROVIDER: 'mock',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_REGION: 'us-east-1',
      S3_ACCESS_KEY: 'agency_minio',
      S3_SECRET_KEY: 'agency_minio_secret',
      S3_BUCKET: 'agency-files',
      S3_FORCE_PATH_STYLE: 'true',
      SEED_ADMIN_PHONE: '09120000000',
    },
  },
})
