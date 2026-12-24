import type { Redis } from 'ioredis'
import type { SseConnectionLimiter } from '../lib/sse'
import type { AppConfig } from '../config/env'
import type { Database } from '../db/client'
import type { RedisKeys } from '../lib/redis-keys'
import type { AiProvider } from '../providers/ai'
import type { MoadianProvider } from '../providers/moadian'
import type { PaymentGatewayMap } from '../providers/payment'
import type { PdfRenderer } from '../providers/pdf'
import type { SignatureAuthorityProvider } from '../providers/signature'
import type { SmsProvider } from '../providers/sms'
import type { StorageProvider } from '../providers/storage'
import type { EventBus } from './events.service'

export type AppDeps = {
  config: AppConfig
  db: Database
  redis: Redis
  keys: RedisKeys
  sms: SmsProvider
  storage: StorageProvider
  pdfRenderer: PdfRenderer
  aiProvider: AiProvider
  paymentGateways: PaymentGatewayMap
  moadian: MoadianProvider
  signatureAuthority: SignatureAuthorityProvider
  events: EventBus
  sseLimiter: SseConnectionLimiter
}
