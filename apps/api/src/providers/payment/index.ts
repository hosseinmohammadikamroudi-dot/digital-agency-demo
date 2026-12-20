import type { AppConfig } from '../../config/env'
import { IdpayGateway } from './idpay'
import type { FetchLike, PaymentGateway, PaymentGatewayId } from './types'
import { ZarinpalGateway } from './zarinpal'

export type PaymentGatewayMap = Partial<Record<PaymentGatewayId, PaymentGateway>>

export function createPaymentGateways(config: AppConfig, fetchImpl?: FetchLike): PaymentGatewayMap {
  const gateways: PaymentGatewayMap = {}
  if (config.ZARINPAL_MERCHANT_ID) {
    gateways.zarinpal = new ZarinpalGateway({
      merchantId: config.ZARINPAL_MERCHANT_ID,
      sandbox: config.ZARINPAL_SANDBOX,
      fetchImpl,
    })
  }
  if (config.IDPAY_MERCHANT_ID) {
    gateways.idpay = new IdpayGateway({
      merchantId: config.IDPAY_MERCHANT_ID,
      sandbox: config.IDPAY_SANDBOX,
      fetchImpl,
    })
  }
  return gateways
}

export * from './types'
export { IdpayGateway } from './idpay'
export { ZarinpalGateway } from './zarinpal'
