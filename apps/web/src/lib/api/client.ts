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

export type SseHandler = (event: string, data: unknown) => void

/**
 * Sends a JSON request and consumes a Server-Sent Events response stream.
 * Each `event:`/`data:` block is parsed and forwarded to `onEvent`.
 */
export async function apiSseRequest(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal; onEvent: SseHandler },
): Promise<void> {
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'POST',
      headers,
      signal: options.signal,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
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
    if (response.status === 401) unauthorizedHandler?.()
    throw error
  }
  if (!response.body) {
    throw new ApiError(0, 'stream_unavailable', 'پاسخ جریانی سرور در دسترس نیست.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const flushBlock = (block: string) => {
    let event = 'message'
    const dataLines: string[] = []
    for (const rawLine of block.split(/\r?\n/)) {
      if (!rawLine || rawLine.startsWith(':')) continue
      if (rawLine.startsWith('event:')) event = rawLine.slice(6).trim()
      else if (rawLine.startsWith('data:')) dataLines.push(rawLine.slice(5).trimStart())
    }
    if (dataLines.length === 0) return
    const rawData = dataLines.join('\n')
    let data: unknown = rawData
    try {
      data = JSON.parse(rawData) as unknown
    } catch {
      /* keep raw string */
    }
    options.onEvent(event, data)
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
