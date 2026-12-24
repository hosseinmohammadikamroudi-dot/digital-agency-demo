import { randomUUID } from 'node:crypto'
import type { Permission } from '@agency/shared'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import Fastify, { type FastifyInstance, type FastifyRequest, type FastifyServerOptions } from 'fastify'
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod'
import Redis from 'ioredis'
import { loadConfig, type AppConfig } from './config/env'
import { createDatabase, type Database } from './db/client'
import { AppError, ForbiddenError, TooManyRequestsError } from './lib/errors'
import { API_VERSION } from './lib/http'
import { createRedisKeys } from './lib/redis-keys'
import { SseConnectionLimiter } from './lib/sse'
import { createAiProvider, type AiProvider } from './providers/ai'
import { createMoadianProvider, type MoadianProvider } from './providers/moadian'
import { createPaymentGateways, type PaymentGatewayMap } from './providers/payment'
import { createPdfRenderer, type PdfRenderer } from './providers/pdf'
import { createSignatureAuthorityProvider, type SignatureAuthorityProvider } from './providers/signature'
import { createSmsProvider, type SmsProvider } from './providers/sms'
import { createStorageProvider, type StorageProvider } from './providers/storage'
import { registerAdminArticleRoutes } from './routes/adminArticles'
import { registerAdminCatalogRoutes } from './routes/adminCatalog'
import { registerAdminContractRoutes } from './routes/adminContracts'
import { registerAdminInvoiceRoutes } from './routes/adminInvoices'
import { registerAdminAuditLogRoutes } from './routes/adminAuditLogs'
import { registerAdminRefundRoutes } from './routes/adminRefunds'
import { registerAdminReportRoutes } from './routes/adminReports'
import { registerAdminRoleRoutes } from './routes/adminRoles'
import { registerAdminUserRoutes } from './routes/adminUsers'
import { registerArticleRoutes } from './routes/articles'
import { registerAssistantRoutes } from './routes/assistant'
import { registerAuthRoutes } from './routes/auth'
import { registerCatalogRoutes } from './routes/catalog'
import { registerContractRoutes } from './routes/contracts'
import { registerEstimateRoutes } from './routes/estimates'
import { registerHealthRoutes } from './routes/health'
import { registerInvoiceRoutes } from './routes/invoices'
import { registerNotificationRoutes } from './routes/notifications'
import { registerOrderRoutes } from './routes/orders'
import { registerPaymentRoutes } from './routes/payments'
import { registerQuoteRoutes } from './routes/quotes'
import { registerRefundRoutes } from './routes/refunds'
import { registerSeoRoutes } from './routes/seo'
import { registerUploadRoutes } from './routes/uploads'
import { writeAuditLog } from './services/audit.service'
import { authenticate, hasPermission } from './services/auth.service'
import type { AppDeps } from './services/context'
import { InMemoryEventBus, RedisEventBus, type EventBus } from './services/events.service'
import './types'

export type BuildAppOptions = {
  config?: AppConfig
  db?: Database
  redis?: Redis
  sms?: SmsProvider
  storage?: StorageProvider
  pdfRenderer?: PdfRenderer
  aiProvider?: AiProvider
  paymentGateways?: PaymentGatewayMap
  moadian?: MoadianProvider
  signatureAuthority?: SignatureAuthorityProvider
  events?: EventBus
  logger?: boolean | FastifyServerOptions['logger']
}

const LOG_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  'headers.authorization',
  'headers.cookie',
  '*.authorization',
  '*.token',
  '*.access_token',
  '*.refresh_token',
  '*.password',
  '*.apiKey',
]

function resolveLogger(config: AppConfig): boolean | FastifyServerOptions['logger'] {
  if (config.LOG_LEVEL === 'silent') return false
  if (config.NODE_ENV === 'development') {
    return {
      level: config.LOG_LEVEL,
      redact: { paths: LOG_REDACT_PATHS, censor: '[redacted]' },
      transport: {
        target: 'pino-pretty',
        options: { translateTime: 'SYS:standard', ignore: 'pid,hostname' },
      },
    }
  }
  return { level: config.LOG_LEVEL, redact: { paths: LOG_REDACT_PATHS, censor: '[redacted]' } }
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig()
  const app = Fastify({
    logger: options.logger ?? resolveLogger(config),
    genReqId: () => randomUUID(),
    trustProxy: config.TRUST_PROXY,
    bodyLimit: 1024 * 1024,
  })

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  app.addHook('onRequest', async (request, reply) => {
    reply.header('x-request-id', request.id)
  })

  const ownsDb = !options.db
  const dbHandle = options.db ? { db: options.db, close: async () => undefined } : createDatabase(config.DATABASE_URL)

  const ownsRedis = !options.redis
  const redis =
    options.redis ??
    new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 3000,
      retryStrategy: (times) => Math.min(times * 200, 2000),
    })
  redis.on('error', (error) => {
    app.log.warn({ err: error }, 'Redis connection error')
  })

  const keys = createRedisKeys(config.REDIS_PREFIX)
  const events =
    options.events ??
    (config.REALTIME_ENABLED
      ? new RedisEventBus(redis, config.REDIS_PREFIX, (error) => {
          app.log.warn({ err: error }, 'Realtime event bus error')
        })
      : new InMemoryEventBus())
  const deps: AppDeps = {
    config,
    db: dbHandle.db,
    redis,
    keys,
    sms: options.sms ?? createSmsProvider(config),
    storage: options.storage ?? createStorageProvider(config),
    pdfRenderer: options.pdfRenderer ?? createPdfRenderer(config),
    aiProvider: options.aiProvider ?? createAiProvider(config),
    paymentGateways: options.paymentGateways ?? createPaymentGateways(config),
    moadian: options.moadian ?? createMoadianProvider(config),
    signatureAuthority: options.signatureAuthority ?? createSignatureAuthorityProvider(config),
    events,
    sseLimiter: new SseConnectionLimiter(),
  }

  app.decorate('deps', deps)
  app.decorateRequest('auth', null)

  app.addHook('onClose', async () => {
    await deps.events.close().catch(() => undefined)
    if (ownsRedis) {
      try {
        await redis.quit()
      } catch {
        redis.disconnect()
      }
    }
    if (ownsDb) {
      await dbHandle.close()
    }
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      })
    }

    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.code(400).send({
        error: {
          code: 'validation_error',
          message: 'داده‌های ورودی معتبر نیستند.',
          details: error.validation.map((item) => ({
            path: item.instancePath,
            message: item.message,
            code: item.keyword,
          })),
        },
      })
    }

    const fastifyError = error as {
      statusCode?: unknown
      code?: unknown
      message?: unknown
      validation?: unknown
    }

    if (fastifyError.validation) {
      return reply.code(400).send({
        error: {
          code: 'validation_error',
          message: 'داده‌های ورودی معتبر نیستند.',
          details: fastifyError.validation,
        },
      })
    }

    const statusCode = typeof fastifyError.statusCode === 'number' ? fastifyError.statusCode : 500
    if (statusCode >= 400 && statusCode < 500) {
      return reply.code(statusCode).send({
        error: {
          code: typeof fastifyError.code === 'string' ? fastifyError.code : 'bad_request',
          message: typeof fastifyError.message === 'string' ? fastifyError.message : 'درخواست نامعتبر است.',
        },
      })
    }

    request.log.error({ err: error }, 'Unhandled request error')
    return reply.code(500).send({
      error: {
        code: 'internal_error',
        message: 'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.',
      },
    })
  })

  app.setNotFoundHandler((_request, reply) => {
    return reply.code(404).send({
      error: { code: 'not_found', message: 'مسیر موردنظر پیدا نشد.' },
    })
  })

  const docsEnabled = config.ENABLE_DOCS
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", 'data:', ...(docsEnabled ? ['validator.swagger.io'] : [])],
        scriptSrc: ["'self'", ...(docsEnabled ? ["'unsafe-inline'"] : [])],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", ...(docsEnabled ? ["'unsafe-inline'"] : [])],
        objectSrc: ["'none'"],
        connectSrc: ["'self'"],
      },
    },
  })

  await app.register(cors, {
    origin: config.CORS_ORIGIN.includes('*') ? true : config.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Last-Event-ID'],
    maxAge: 86_400,
  })

  await app.register(rateLimit, {
    global: true,
    max: 300,
    timeWindow: '1 minute',
    redis,
    nameSpace: keys.rateLimit,
    skipOnError: true,
    errorResponseBuilder: () =>
      new TooManyRequestsError('rate_limited', 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.'),
  })

  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'Digital Agency Platform API',
        description: 'API پلتفرم آژانس دیجیتال: احراز هویت پیامکی، کاتالوگ خدمات، برآورد قیمت، سفارش‌ها و پرداخت.',
        version: API_VERSION,
      },
      servers: [{ url: config.PUBLIC_API_URL, description: 'API server' }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            description: 'توکن نشست که پس از تأیید کد پیامکی دریافت می‌شود.',
          },
        },
      },
      tags: [
        { name: 'Health', description: 'بررسی سلامت سرویس' },
        { name: 'Auth', description: 'ورود با کد پیامکی و پروفایل' },
        { name: 'Catalog', description: 'خدمات، پرسش‌ها و پلن‌ها' },
        { name: 'Quotes', description: 'محاسبه برآورد قیمت' },
        { name: 'Estimates', description: 'برآوردهای ذخیره‌شده مشتری' },
        { name: 'Orders', description: 'سفارش‌ها، گفت‌وگو و فایل‌ها' },
        { name: 'Payments', description: 'پرداخت آنلاین، بازگشت از درگاه و درخواست بازپرداخت' },
        { name: 'Refunds', description: 'درخواست‌های بازپرداخت مشتری و مدیریت بازپرداخت' },
        { name: 'Reports', description: 'گزارش‌های مدیریتی، خروجی CSV و گزارش ممیزی' },
        { name: 'Invoices', description: 'فاکتورهای داخلی، مالیات و دریافت PDF' },
        { name: 'Contracts', description: 'قراردادها، امضای الکترونیکی ساده و اعتبارسنجی' },
        { name: 'Assistant', description: 'دستیار هوشمند با جریان پاسخ SSE و جایگزین قاعده‌محور' },
        { name: 'Notifications', description: 'اعلان‌های سرور و جریان زنده SSE' },
        { name: 'SEO', description: 'robots.txt و نقشه سایت XML' },
        { name: 'Uploads', description: 'آپلود مستقیم فایل' },
        { name: 'Articles', description: 'مقالات منتشرشده وبلاگ' },
        { name: 'Admin', description: 'مدیریت کاتالوگ، محتوا، نقش‌ها و کاربران' },
      ],
    },
    transform: jsonSchemaTransform,
  })

  if (config.ENABLE_DOCS) {
    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: { docExpansion: 'list', deepLinking: true },
    })
  }

  app.decorate('authenticate', async (request: FastifyRequest) => {
    const header = request.headers.authorization
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined
    request.auth = await authenticate(deps, token)
  })

  app.decorate('requirePermission', (permission: Permission) => {
    return async (request: FastifyRequest) => {
      const header = request.headers.authorization
      const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined
      const auth = await authenticate(deps, token)
      request.auth = auth
      if (!hasPermission(auth, permission)) {
        throw new ForbiddenError()
      }
    }
  })

  app.decorate('requireAnyPermission', (...permissions: Permission[]) => {
    return async (request: FastifyRequest) => {
      const header = request.headers.authorization
      const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined
      const auth = await authenticate(deps, token)
      request.auth = auth
      if (!permissions.some((permission) => hasPermission(auth, permission))) {
        throw new ForbiddenError()
      }
    }
  })

  registerSeoRoutes(app)
  registerHealthRoutes(app)

  await app.register(
    async (api) => {
      await api.register(async (authApp) => registerAuthRoutes(authApp), { prefix: '/auth' })
      await api.register(async (catalogApp) => registerCatalogRoutes(catalogApp), { prefix: '/catalog' })
      await api.register(async (quoteApp) => registerQuoteRoutes(quoteApp), { prefix: '/quotes' })
      await api.register(async (estimateApp) => registerEstimateRoutes(estimateApp), { prefix: '/estimates' })
      await api.register(async (orderApp) => registerOrderRoutes(orderApp), { prefix: '/orders' })
      await api.register(async (paymentApp) => registerPaymentRoutes(paymentApp), { prefix: '/payments' })
      await api.register(async (invoiceApp) => registerInvoiceRoutes(invoiceApp), { prefix: '/invoices' })
      await api.register(async (notificationApp) => registerNotificationRoutes(notificationApp), {
        prefix: '/notifications',
      })
      await api.register(async (refundApp) => registerRefundRoutes(refundApp), { prefix: '/refunds' })
      await api.register(async (contractApp) => registerContractRoutes(contractApp), { prefix: '/contracts' })
      await api.register(async (uploadApp) => registerUploadRoutes(uploadApp), { prefix: '/uploads' })
      await api.register(async (articleApp) => registerArticleRoutes(articleApp), { prefix: '/articles' })
      await api.register(async (assistantApp) => registerAssistantRoutes(assistantApp), { prefix: '/assistant' })
      await api.register(async (seoApp) => registerSeoRoutes(seoApp), { prefix: '/seo' })
      await api.register(
        async (adminApp) => {
          adminApp.addHook('onResponse', async (request, reply) => {
            if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return
            if (reply.statusCode >= 400) return
            const auth = request.auth
            if (!auth) return
            const routeConfig = request.routeOptions.config as
              { audit?: { action?: string; entityType?: string; entityParam?: string } } | undefined
            const routeUrl = request.routeOptions.url ?? request.url
            const params = (request.params ?? {}) as Record<string, unknown>
            const paramKey = routeConfig?.audit?.entityParam
            const rawEntityId = paramKey ? params[paramKey] : (params.id ?? params.userId ?? params.slug)
            const segments = routeUrl
              .replace(/^.*?\/admin\/?/, '')
              .split('/')
              .filter(Boolean)
            const entityType = routeConfig?.audit?.entityType ?? segments[0] ?? 'admin'
            const action =
              routeConfig?.audit?.action ??
              `${request.method} /admin/${segments.map((segment) => (segment.startsWith(':') ? segment : segment)).join('/')}`
            const safeParams = Object.fromEntries(
              Object.entries(params).filter(([key]) => !['password', 'code', 'token'].includes(key)),
            )
            try {
              await writeAuditLog(deps, {
                actorUserId: auth.user.id,
                action,
                entityType,
                entityId: rawEntityId !== undefined && rawEntityId !== null ? String(rawEntityId) : null,
                metadata: {
                  method: request.method,
                  path: routeUrl,
                  params: safeParams,
                  statusCode: reply.statusCode,
                },
                ip: request.ip,
                userAgent: typeof request.headers['user-agent'] === 'string' ? request.headers['user-agent'] : null,
              })
            } catch (error) {
              request.log.warn({ err: error }, 'Failed to write admin audit log')
            }
          })

          await adminApp.register(async (catalogApp) => registerAdminCatalogRoutes(catalogApp), {
            prefix: '/catalog',
          })
          await adminApp.register(async (articleApp) => registerAdminArticleRoutes(articleApp), {
            prefix: '/articles',
          })
          await adminApp.register(async (invoiceApp) => registerAdminInvoiceRoutes(invoiceApp), {
            prefix: '/invoices',
          })
          await adminApp.register(async (contractApp) => registerAdminContractRoutes(contractApp), {
            prefix: '/contracts',
          })
          await adminApp.register(async (refundApp) => registerAdminRefundRoutes(refundApp), { prefix: '/refunds' })
          await adminApp.register(async (reportApp) => registerAdminReportRoutes(reportApp), { prefix: '/reports' })
          await adminApp.register(async (auditApp) => registerAdminAuditLogRoutes(auditApp), {
            prefix: '/audit-logs',
          })
          await adminApp.register(async (roleApp) => registerAdminRoleRoutes(roleApp), { prefix: '/roles' })
          await adminApp.register(async (userApp) => registerAdminUserRoutes(userApp), { prefix: '/users' })
        },
        { prefix: '/admin' },
      )
    },
    { prefix: config.API_PREFIX },
  )

  return app
}
