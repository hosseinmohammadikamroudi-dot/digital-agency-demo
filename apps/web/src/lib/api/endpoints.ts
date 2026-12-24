import type {
  AdminInvoice,
  AdminRefund,
  AdminUser,
  AdminUserUpdateInput,
  Article,
  ArticleCreateInput,
  ArticleUpdateInput,
  AssistantChatResponse,
  AssistantMessage,
  AuditLog,
  Catalog,
  ContractCreateInput,
  ContractDetail,
  ContractListItem,
  ContractReport,
  ContractSignConfirmInput,
  ContractSignOtpRequestInput,
  ContractSignOtpResponse,
  ContractStatus,
  ContractUpdateInput,
  ContractVerifyResponse,
  Estimate,
  EstimateInput,
  FileDownloadResponse,
  InvoiceCreateInput,
  InvoiceDetail,
  InvoiceReport,
  InvoiceStatus,
  Notification,
  Order,
  OrderCreateInput,
  OrderFile,
  OrderFileCreateInput,
  OrderMessage,
  OrderStatus,
  OrderStatusUpdate,
  OrderSummary,
  OtpRequestResponse,
  OtpVerifyResponse,
  PaymentCreateInput,
  PaymentCreateResponse,
  PaymentProvider,
  PaymentReport,
  PaymentStatus,
  PdfStatus,
  Plan,
  PlanCreateInput,
  PlanUpdateInput,
  PresignUploadInput,
  PresignUploadResponse,
  Question,
  QuestionCreateInput,
  QuestionUpdateInput,
  QuoteInput,
  QuoteResponse,
  RefundApproveInput,
  RefundListQuery,
  RefundRejectInput,
  RefundRequestInput,
  ReportOverview,
  Role,
  RoleCreateInput,
  RoleUpdateInput,
  Service,
  ServiceCreateInput,
  ServicePricingUpdateInput,
  ServiceUpdateInput,
  UpdateProfileInput,
  User,
} from '@agency/shared'
import { ApiError, apiDownload, apiRequest, apiSseRequest } from './client'

export type OrderListResponse<TItem = Order | OrderSummary> = {
  items: TItem[]
  total: number
  page: number
  pageSize: number
}

export type OrderListParams = {
  status?: OrderStatus
  page?: number
  pageSize?: number
}

export type InvoiceListParams = {
  status?: InvoiceStatus
  orderId?: string
  query?: string
  page?: number
  pageSize?: number
}

export type InvoiceListResponse = {
  items: AdminInvoice[]
  total: number
  page: number
  pageSize: number
}

export type ContractListParams = {
  status?: ContractStatus
  orderId?: string
  page?: number
  pageSize?: number
}

export type ContractListResponse = {
  items: ContractListItem[]
  total: number
  page: number
  pageSize: number
}

export type ReportRangeParams = {
  from?: string
  to?: string
}

export type NotificationListParams = {
  unreadOnly?: boolean
  page?: number
  pageSize?: number
}

export type NotificationListResponse = {
  items: Notification[]
  total: number
  unreadCount: number
  page: number
  pageSize: number
  latestSeq: number | null
}

export type RefundListParams = Partial<RefundListQuery>

export type RefundListResponse = {
  items: AdminRefund[]
  total: number
  page: number
  pageSize: number
}

export type InvoiceReportParams = InvoiceListParams &
  ReportRangeParams & {
    pdfStatus?: PdfStatus
  }

export type PaymentReportParams = ReportRangeParams & {
  status?: PaymentStatus
  provider?: PaymentProvider
  orderId?: string
  query?: string
  page?: number
  pageSize?: number
}

export type ContractReportParams = ContractListParams &
  ReportRangeParams & {
    pdfStatus?: PdfStatus
  }

export type AuditLogParams = {
  action?: string
  entityType?: string
  actorId?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export type AuditLogsResponse = {
  items: AuditLog[]
  total: number
  page: number
  pageSize: number
}

export type ReportExportKind = 'invoices' | 'payments' | 'contracts'

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const authApi = {
  requestOtp: (phone: string) =>
    apiRequest<OtpRequestResponse>('/auth/otp/request', {
      method: 'POST',
      body: { phone },
      skipUnauthorizedHandler: true,
    }),
  verifyOtp: (phone: string, code: string) =>
    apiRequest<OtpVerifyResponse>('/auth/otp/verify', {
      method: 'POST',
      body: { phone, code },
      skipUnauthorizedHandler: true,
    }),
  me: () => apiRequest<{ user: User }>('/auth/me'),
  logout: () => apiRequest<{ ok: true }>('/auth/logout', { method: 'POST' }),
  updateProfile: (input: UpdateProfileInput) =>
    apiRequest<{ user: User }>('/auth/me', { method: 'PATCH', body: input }),
}

export const catalogApi = {
  services: () => apiRequest<{ items: Service[] }>('/catalog/services'),
  questions: () => apiRequest<{ items: Question[] }>('/catalog/questions'),
  plans: () => apiRequest<{ items: Plan[] }>('/catalog/plans'),
}

export const articlesApi = {
  list: (params: { category?: string } = {}) => apiRequest<{ items: Article[] }>(`/articles${buildQuery(params)}`),
  get: (slug: string) => apiRequest<{ article: Article }>(`/articles/${encodeURIComponent(slug)}`),
}

export type AdminUsersParams = {
  query?: string
  role?: string
  active?: boolean
  page?: number
  pageSize?: number
}

export type AdminUsersListResponse = {
  items: AdminUser[]
  total: number
  page: number
  pageSize: number
}

export const adminApi = {
  catalog: () => apiRequest<Catalog>('/admin/catalog'),
  createService: (input: ServiceCreateInput) =>
    apiRequest<{ service: Service }>('/admin/catalog/services', { method: 'POST', body: input }),
  updateService: (id: string, input: ServiceUpdateInput) =>
    apiRequest<{ service: Service }>(`/admin/catalog/services/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    }),
  updateServicePricing: (id: string, input: ServicePricingUpdateInput) =>
    apiRequest<{ service: Service }>(`/admin/catalog/services/${encodeURIComponent(id)}/pricing`, {
      method: 'PATCH',
      body: input,
    }),
  deleteService: (id: string) =>
    apiRequest<{ ok: true }>(`/admin/catalog/services/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createPlan: (input: PlanCreateInput) =>
    apiRequest<{ plan: Plan }>('/admin/catalog/plans', { method: 'POST', body: input }),
  updatePlan: (slug: string, input: PlanUpdateInput) =>
    apiRequest<{ plan: Plan }>(`/admin/catalog/plans/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      body: input,
    }),
  deletePlan: (slug: string) =>
    apiRequest<{ ok: true }>(`/admin/catalog/plans/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
  createQuestion: (input: QuestionCreateInput) =>
    apiRequest<{ question: Question }>('/admin/catalog/questions', { method: 'POST', body: input }),
  updateQuestion: (id: string, input: QuestionUpdateInput) =>
    apiRequest<{ question: Question }>(`/admin/catalog/questions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    }),
  deleteQuestion: (id: string) =>
    apiRequest<{ ok: true }>(`/admin/catalog/questions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  articles: () => apiRequest<{ items: Article[] }>('/admin/articles'),
  createArticle: (input: ArticleCreateInput) =>
    apiRequest<{ article: Article }>('/admin/articles', { method: 'POST', body: input }),
  updateArticle: (id: string, input: ArticleUpdateInput) =>
    apiRequest<{ article: Article }>(`/admin/articles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    }),
  deleteArticle: (id: string) =>
    apiRequest<{ ok: true }>(`/admin/articles/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  roles: () => apiRequest<{ items: Role[] }>('/admin/roles'),
  createRole: (input: RoleCreateInput) => apiRequest<{ role: Role }>('/admin/roles', { method: 'POST', body: input }),
  updateRole: (id: string, input: RoleUpdateInput) =>
    apiRequest<{ role: Role }>(`/admin/roles/${encodeURIComponent(id)}`, { method: 'PATCH', body: input }),
  deleteRole: (id: string) => apiRequest<{ ok: true }>(`/admin/roles/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  users: (params: AdminUsersParams = {}) =>
    apiRequest<AdminUsersListResponse>(`/admin/users${buildQuery({ ...params })}`),
  updateUser: (id: string, input: AdminUserUpdateInput) =>
    apiRequest<{ user: AdminUser }>(`/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: input }),
  invoices: (params: InvoiceListParams = {}) =>
    apiRequest<InvoiceListResponse>(`/admin/invoices${buildQuery({ ...params })}`),
  createInvoice: (input: InvoiceCreateInput) =>
    apiRequest<{ invoice: InvoiceDetail }>('/admin/invoices', { method: 'POST', body: input }),
  getInvoice: (id: string) => apiRequest<{ invoice: InvoiceDetail }>(`/admin/invoices/${id}`),
  downloadInvoice: (id: string) => apiRequest<FileDownloadResponse>(`/admin/invoices/${id}/download`),
  regenerateInvoice: (id: string) =>
    apiRequest<{ invoice: InvoiceDetail }>(`/admin/invoices/${id}/regenerate`, { method: 'POST' }),
  voidInvoice: (id: string) => apiRequest<{ invoice: InvoiceDetail }>(`/admin/invoices/${id}/void`, { method: 'POST' }),
  contracts: (params: ContractListParams = {}) =>
    apiRequest<ContractListResponse>(`/admin/contracts${buildQuery({ ...params })}`),
  createContract: (input: ContractCreateInput) =>
    apiRequest<{ contract: ContractDetail }>('/admin/contracts', { method: 'POST', body: input }),
  getContract: (id: string) => apiRequest<{ contract: ContractDetail }>(`/admin/contracts/${id}`),
  updateContract: (id: string, input: ContractUpdateInput) =>
    apiRequest<{ contract: ContractDetail }>(`/admin/contracts/${id}`, { method: 'PATCH', body: input }),
  sendContract: (id: string) =>
    apiRequest<{ contract: ContractDetail }>(`/admin/contracts/${id}/send`, { method: 'POST' }),
  cancelContract: (id: string) =>
    apiRequest<{ contract: ContractDetail }>(`/admin/contracts/${id}/cancel`, { method: 'POST' }),
  downloadContract: (id: string) => apiRequest<FileDownloadResponse>(`/admin/contracts/${id}/download`),
  regenerateContract: (id: string) =>
    apiRequest<{ contract: ContractDetail }>(`/admin/contracts/${id}/regenerate`, { method: 'POST' }),
  refunds: (params: RefundListParams = {}) =>
    apiRequest<RefundListResponse>(`/admin/refunds${buildQuery({ ...params })}`),
  approveRefund: (id: string, input: RefundApproveInput) =>
    apiRequest<{ refund: AdminRefund }>(`/admin/refunds/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: input,
    }),
  rejectRefund: (id: string, input: RefundRejectInput) =>
    apiRequest<{ refund: AdminRefund }>(`/admin/refunds/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: input,
    }),
  reportOverview: (params: ReportRangeParams = {}) =>
    apiRequest<ReportOverview>(`/admin/reports/overview${buildQuery({ ...params })}`),
  reportInvoices: (params: InvoiceReportParams = {}) =>
    apiRequest<InvoiceReport>(`/admin/reports/invoices${buildQuery({ ...params })}`),
  reportPayments: (params: PaymentReportParams = {}) =>
    apiRequest<PaymentReport>(`/admin/reports/payments${buildQuery({ ...params })}`),
  reportContracts: (params: ContractReportParams = {}) =>
    apiRequest<ContractReport>(`/admin/reports/contracts${buildQuery({ ...params })}`),
  exportReportCsv: (kind: ReportExportKind, params: Record<string, string | number | undefined> = {}) =>
    apiDownload(`/admin/reports/${kind}.csv${buildQuery(params)}`, `${kind}.csv`),
  auditLogs: (params: AuditLogParams = {}) =>
    apiRequest<AuditLogsResponse>(`/admin/audit-logs${buildQuery({ ...params })}`),
}

export const quotesApi = {
  calculate: (input: QuoteInput) => apiRequest<QuoteResponse>('/quotes/calculate', { method: 'POST', body: input }),
}

export const estimatesApi = {
  list: () => apiRequest<{ items: Estimate[] }>('/estimates'),
  get: (id: string) => apiRequest<{ estimate: Estimate }>(`/estimates/${id}`),
  create: (input: EstimateInput) => apiRequest<{ estimate: Estimate }>('/estimates', { method: 'POST', body: input }),
}

export const ordersApi = {
  list: (params: OrderListParams = {}) =>
    apiRequest<OrderListResponse<Order | OrderSummary>>(`/orders${buildQuery({ ...params })}`),
  async listDetailed(params: OrderListParams = {}): Promise<OrderListResponse<Order>> {
    const response = await apiRequest<OrderListResponse<Order>>(
      `/orders${buildQuery({ ...params, details: true, pageSize: params.pageSize ?? 50 })}`,
    )
    return response
  },
  async listSummaries(params: OrderListParams = {}): Promise<OrderListResponse<OrderSummary>> {
    return (await apiRequest<OrderListResponse<OrderSummary>>(
      `/orders${buildQuery(params)}`,
    )) as OrderListResponse<OrderSummary>
  },
  get: (id: string) => apiRequest<{ order: Order }>(`/orders/${id}`),
  create: (input: OrderCreateInput) => apiRequest<{ order: Order }>('/orders', { method: 'POST', body: input }),
  updateStatus: (id: string, input: OrderStatusUpdate) =>
    apiRequest<{ order: Order }>(`/orders/${id}/status`, { method: 'PATCH', body: input }),
  sendMessage: (id: string, body: string) =>
    apiRequest<{ message: OrderMessage }>(`/orders/${id}/messages`, { method: 'POST', body: { body } }),
  presignUpload: (input: PresignUploadInput) =>
    apiRequest<PresignUploadResponse>('/uploads/presign', { method: 'POST', body: input }),
  attachFile: (orderId: string, input: OrderFileCreateInput) =>
    apiRequest<{ file: OrderFile }>(`/orders/${orderId}/files`, { method: 'POST', body: input }),
  downloadFile: (orderId: string, fileId: string) =>
    apiRequest<FileDownloadResponse>(`/orders/${orderId}/files/${fileId}/download`),
  createPayment: (orderId: string, input: PaymentCreateInput = {}) =>
    apiRequest<PaymentCreateResponse>(`/orders/${orderId}/payments`, { method: 'POST', body: input }),
  confirmPayment: (orderId: string, paymentId: string) =>
    apiRequest<{ order: Order }>(`/orders/${orderId}/payments/${paymentId}/confirm`, { method: 'POST' }),
  requestRefund: (paymentId: string, input: RefundRequestInput) =>
    apiRequest<{ refund: AdminRefund }>(`/payments/${encodeURIComponent(paymentId)}/refunds`, {
      method: 'POST',
      body: input,
    }),
  refunds: (params: RefundListParams = {}) => apiRequest<RefundListResponse>(`/refunds${buildQuery({ ...params })}`),
}

export const notificationsApi = {
  list: (params: NotificationListParams = {}) =>
    apiRequest<NotificationListResponse>(`/notifications${buildQuery({ ...params })}`),
  markRead: (id: string) =>
    apiRequest<{ notification: Notification }>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),
  markAllRead: () => apiRequest<{ ok: true; unreadCount: 0 }>('/notifications/read-all', { method: 'POST' }),
}

export const invoicesApi = {
  list: (params: InvoiceListParams = {}) => apiRequest<InvoiceListResponse>(`/invoices${buildQuery({ ...params })}`),
  get: (id: string) => apiRequest<{ invoice: InvoiceDetail }>(`/invoices/${id}`),
  download: (id: string) => apiRequest<FileDownloadResponse>(`/invoices/${id}/download`),
}

export const contractsApi = {
  list: (params: ContractListParams = {}) => apiRequest<ContractListResponse>(`/contracts${buildQuery({ ...params })}`),
  get: (id: string) => apiRequest<{ contract: ContractDetail }>(`/contracts/${id}`),
  download: (id: string) => apiRequest<FileDownloadResponse>(`/contracts/${id}/download`),
  requestSignOtp: (id: string, input: ContractSignOtpRequestInput = {}) =>
    apiRequest<ContractSignOtpResponse>(`/contracts/${id}/sign/otp`, { method: 'POST', body: input }),
  confirmSign: (id: string, input: ContractSignConfirmInput) =>
    apiRequest<{ contract: ContractDetail }>(`/contracts/${id}/sign/confirm`, { method: 'POST', body: input }),
  verify: (hash: string) =>
    apiRequest<ContractVerifyResponse>(`/contracts/verify/${encodeURIComponent(hash)}`, {
      skipUnauthorizedHandler: true,
    }),
}

export type AssistantStreamHandlers = {
  onMeta?: (source: 'ai' | 'fallback') => void
  onDelta?: (delta: string) => void
  onDone?: (response: AssistantChatResponse) => void
}

export function streamAssistantChat(
  messages: AssistantMessage[],
  handlers: AssistantStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  return apiSseRequest('/assistant/chat', {
    method: 'POST',
    body: { messages },
    signal,
    skipUnauthorizedHandler: true,
    onEvent: (event, data) => {
      if (event === 'meta' && data && typeof data === 'object') {
        const source = (data as { source?: unknown }).source
        if (source === 'ai' || source === 'fallback') handlers.onMeta?.(source)
      } else if (event === 'delta' && data && typeof data === 'object') {
        const delta = (data as { delta?: unknown }).delta
        if (typeof delta === 'string') handlers.onDelta?.(delta)
      } else if (event === 'done' && data && typeof data === 'object') {
        const payload = data as Partial<AssistantChatResponse>
        if (typeof payload.reply === 'string') {
          handlers.onDone?.({
            reply: payload.reply,
            source: payload.source === 'ai' ? 'ai' : 'fallback',
            links: Array.isArray(payload.links) ? payload.links : [],
          })
        }
      }
    },
  })
}

export const assistantApi = {
  chat: (messages: AssistantMessage[], signal?: AbortSignal) =>
    apiRequest<AssistantChatResponse>('/assistant/chat?stream=false', {
      method: 'POST',
      body: { messages },
      signal,
      skipUnauthorizedHandler: true,
    }),
}

export async function putFileToStorage(uploadUrl: string, headers: Record<string, string>, file: File): Promise<void> {
  let response: Response
  try {
    response = await fetch(uploadUrl, { method: 'PUT', headers, body: file })
  } catch {
    throw new ApiError(0, 'upload_network_error', 'ارسال فایل به فضای ذخیره‌سازی ناموفق بود. اتصال را بررسی کنید.')
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      'upload_failed',
      'آپلود فایل روی فضای ذخیره‌سازی ناموفق بود. پیکربندی S3/MinIO را بررسی کنید.',
    )
  }
}
