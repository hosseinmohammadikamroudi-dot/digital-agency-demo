const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '/api/v1'
const TOKEN_KEY = 'agency-session'

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type ErrorEnvelope = {
  error?: {
    code?: unknown
    message?: unknown
    details?: unknown
  }
}

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): () => void {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    /* storage is optional */
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage is optional */
  }
}

export type ApiRequestOptions = {
  method?: string
  body?: unknown
  signal?: AbortSignal
  /** Do not call the global unauthorized handler for this request. */
  skipUnauthorizedHandler?: boolean
}

function parseError(payload: unknown, status: number): ApiError {
  const envelope = (payload && typeof payload === 'object' ? payload : {}) as ErrorEnvelope
  const code = typeof envelope.error?.code === 'string' ? envelope.error.code : 'request_failed'
  const message =
    typeof envelope.error?.message === 'string' && envelope.error.message.trim()
      ? envelope.error.message
      : 'درخواست با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
  return new ApiError(status, code, message, envelope.error?.details)
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      signal: options.signal,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'network_error', 'ارتباط با سرور برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.')
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text) as unknown
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const error = parseError(payload, response.status)
    if (response.status === 401 && !options.skipUnauthorizedHandler) {
      unauthorizedHandler?.()
    }
    throw error
  }

  return payload as T
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof Error) return new ApiError(0, 'unknown_error', error.message || 'خطای غیرمنتظره رخ داد.')
  return new ApiError(0, 'unknown_error', 'خطای غیرمنتظره رخ داد.')
}

export type SseHandler = (event: string, data: unknown, id?: string) => void

export type ParsedSseBlock = {
  event: string
  data: unknown
  id?: string
}

/**
 * Parses a single Server-Sent Events block. Comment-only blocks (`: ping`) return null.
 */
export function parseSseBlock(block: string): ParsedSseBlock | null {
  let event = 'message'
  let id: string | undefined
  const dataLines: string[] = []
  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(':')) continue
    if (rawLine.startsWith('event:')) event = rawLine.slice(6).trim()
    else if (rawLine.startsWith('data:')) dataLines.push(rawLine.slice(5).trimStart())
    else if (rawLine.startsWith('id:')) {
      const value = rawLine.slice(3).trim()
      if (value) id = value
    }
  }
  if (dataLines.length === 0) return null
  const rawData = dataLines.join('\n')
  let data: unknown = rawData
  try {
    data = JSON.parse(rawData) as unknown
  } catch {
    /* keep raw string */
  }
  return id === undefined ? { event, data } : { event, data, id }
}

export type ApiSseRequestOptions = {
  method?: 'GET' | 'POST'
  headers?: Record<string, string>
  body?: unknown
  /** Sent as the Last-Event-ID header so the server can replay missed events. */
  lastEventId?: string | number | null
  signal?: AbortSignal
  onEvent: SseHandler
  skipUnauthorizedHandler?: boolean
}

/**
 * Consumes a Server-Sent Events response stream with fetch streaming, so the
 * session token stays in the Authorization header (never in the URL).
 */
export async function apiSseRequest(path: string, options: ApiSseRequestOptions): Promise<void> {
  const hasBody = options.body !== undefined
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.lastEventId !== undefined && options.lastEventId !== null && options.lastEventId !== '') {
    headers['Last-Event-ID'] = String(options.lastEventId)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      signal: options.signal,
      body: hasBody ? JSON.stringify(options.body) : undefined,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'network_error', 'ارتباط با سرور برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.')
  }

  if (!response.ok) {
    const text = await response.text()
    let payload: unknown = null
    if (text) {
      try {
        payload = JSON.parse(text) as unknown
      } catch {
        payload = null
      }
    }
    const error = parseError(payload, response.status)
    if (response.status === 401 && !options.skipUnauthorizedHandler) unauthorizedHandler?.()
    throw error
  }
  if (!response.body) {
    throw new ApiError(0, 'stream_unavailable', 'پاسخ جریانی سرور در دسترس نیست.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const flushBlock = (block: string) => {
    const parsed = parseSseBlock(block)
    if (parsed) options.onEvent(parsed.event, parsed.data, parsed.id)
  }

  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let separator = buffer.search(/\r?\n\r?\n/)
      while (separator !== -1) {
        const block = buffer.slice(0, separator)
        const match = buffer.slice(separator).match(/^\r?\n\r?\n/)
        buffer = buffer.slice(separator + (match?.[0].length ?? 2))
        flushBlock(block)
        separator = buffer.search(/\r?\n\r?\n/)
      }
    }
    buffer += decoder.decode()
    if (buffer.trim()) flushBlock(buffer)
  } finally {
    reader.releaseLock()
  }
}

export type DownloadedFile = {
  blob: Blob
  filename: string | null
}

export async function apiDownload(path: string, fallbackFilename = 'download'): Promise<DownloadedFile> {
  const headers: Record<string, string> = { Accept: '*/*' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { method: 'GET', headers })
  } catch {
    throw new ApiError(0, 'network_error', 'ارتباط با سرور برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.')
  }

  if (!response.ok) {
    const text = await response.text()
    let payload: unknown = null
    if (text) {
      try {
        payload = JSON.parse(text) as unknown
      } catch {
        payload = null
      }
    }
    const error = parseError(payload, response.status)
    if (response.status === 401) unauthorizedHandler?.()
    throw error
  }

  const disposition = response.headers.get('content-disposition') ?? ''
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i)
  let filename: string | null = fallbackFilename
  try {
    if (utf8Match?.[1]) filename = decodeURIComponent(utf8Match[1])
    else if (plainMatch?.[1]) filename = plainMatch[1]
  } catch {
    filename = fallbackFilename
  }
  return { blob: await response.blob(), filename }
}
