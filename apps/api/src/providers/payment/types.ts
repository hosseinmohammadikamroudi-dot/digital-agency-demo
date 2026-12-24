export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export type PaymentGatewayId = 'zarinpal' | 'idpay'

export type PaymentRequestInput = {
  amountToman: number
  orderId: string
  orderCode: string
  callbackUrl: string
  description: string
  mobile?: string
  email?: string
}

export type PaymentRequestResult = {
  authority: string
  paymentUrl: string
}

export type PaymentVerifyInput = {
  authority: string
  amountToman: number
  orderId: string
  orderCode: string
}

export type PaymentVerifyResult = {
  ok: boolean
  refId?: string
  code?: string | number
  message?: string
}

export type PaymentRefundInput = {
  authority: string
  amountToman: number
  orderId: string
  orderCode: string
  paymentId: string
  providerRef?: string | null
}

export type PaymentRefundResult = {
  ok: boolean
  providerRef?: string
  code?: string | number
  message?: string
}

export interface PaymentGateway {
  readonly provider: PaymentGatewayId
  request(input: PaymentRequestInput): Promise<PaymentRequestResult>
  verify(input: PaymentVerifyInput): Promise<PaymentVerifyResult>
  refund?(input: PaymentRefundInput): Promise<PaymentRefundResult>
}
