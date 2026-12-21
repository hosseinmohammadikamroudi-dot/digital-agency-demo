import type {
  AdminUser,
  AdminUserUpdateInput,
  Article,
  ArticleCreateInput,
  ArticleUpdateInput,
  Catalog,
  Estimate,
  EstimateInput,
  FileDownloadResponse,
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
  Plan,
  PlanUpdateInput,
  PresignUploadInput,
  PresignUploadResponse,
  Question,
  QuestionCreateInput,
  QuestionUpdateInput,
  QuoteInput,
  QuoteResponse,
  Role,
  RoleCreateInput,
  RoleUpdateInput,
  Service,
  ServicePricingUpdateInput,
  ServiceUpdateInput,
  UpdateProfileInput,
  User,
} from '@agency/shared'
import { ApiError, apiRequest } from './client'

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
  updateService: (id: string, input: ServiceUpdateInput) =>
    apiRequest<{ service: Service }>(`/admin/catalog/services/${id}`, { method: 'PATCH', body: input }),
  updateServicePricing: (id: string, input: ServicePricingUpdateInput) =>
    apiRequest<{ service: Service }>(`/admin/catalog/services/${id}/pricing`, { method: 'PATCH', body: input }),
  updatePlan: (slug: string, input: PlanUpdateInput) =>
    apiRequest<{ plan: Plan }>(`/admin/catalog/plans/${slug}`, { method: 'PATCH', body: input }),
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
