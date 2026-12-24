import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const webDir = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(webDir, '../..')

const API_PORT = 4000
const WEB_PORT = 4173
const apiBase = `http://127.0.0.1:${API_PORT}`
const webBase = `http://127.0.0.1:${WEB_PORT}`

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: webBase,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'fa-IR',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node apps/api/dist/server.js',
      cwd: rootDir,
      url: `${apiBase}/health/live`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        NODE_ENV: 'development',
        HOST: '127.0.0.1',
        PORT: String(API_PORT),
        DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://agency:agency_dev@localhost:5432/agency',
        REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379/0',
        REDIS_PREFIX: `agency-e2e-${Date.now()}:`,
        CORS_ORIGIN: webBase,
        PUBLIC_WEB_URL: webBase,
        PUBLIC_API_URL: apiBase,
        ENABLE_DOCS: 'false',
        TRUST_PROXY: 'false',
        REALTIME_ENABLED: 'true',
        SEO_INDEXING_ENABLED: 'true',
        EXPOSE_OTP_IN_DEV: 'true',
        SMS_PROVIDER: 'mock',
        OTP_RESEND_COOLDOWN_SECONDS: '10',
        OTP_RATE_LIMIT_MAX: '100',
        OTP_IP_RATE_LIMIT_MAX: '200',
        PDF_RENDERER: 'none',
        MOADIAN_ENABLED: 'false',
        SIGNATURE_AUTHORITY_ENABLED: 'false',
      },
    },
    {
      command: `npm run preview -w @agency/web -- --host 127.0.0.1 --port ${WEB_PORT}`,
      cwd: rootDir,
      url: webBase,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
