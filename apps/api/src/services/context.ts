import type { Redis } from 'ioredis'
import type { AppConfig } from '../config/env'
import type { Database } from '../db/client'
import type { RedisKeys } from '../lib/redis-keys'
import type { AiProvider } from '../providers/ai'
import type { PaymentGatewayMap } from '../providers/payment'
import type { PdfRenderer } from '../providers/pdf'
import type { SmsProvider } from '../providers/sms'
import type { StorageProvider } from '../providers/storage'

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
}
