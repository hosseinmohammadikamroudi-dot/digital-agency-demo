import type { AppConfig } from '../../config/env'

export type AiRole = 'system' | 'user' | 'assistant'

export type AiChatMessage = {
  role: AiRole
  content: string
}

export type AiRequestOptions = {
  maxTokens?: number
  temperature?: number
  signal?: AbortSignal
}

export interface AiProvider {
  readonly kind: string
  isConfigured(): boolean
  streamChat(messages: AiChatMessage[], options?: AiRequestOptions): AsyncIterable<string>
}

export type FetchLike = typeof fetch

export class AiProviderError extends Error {
  readonly code: string
  readonly status?: number

  constructor(code: string, message: string, status?: number) {
    super(message)
    this.name = 'AiProviderError'
    this.code = code
    this.status = status
  }
}

export class UnconfiguredAiProvider implements AiProvider {
  readonly kind = 'unconfigured'

  isConfigured(): boolean {
    return false
  }

  streamChat(): AsyncIterable<string> {
    return {
      [Symbol.asyncIterator]() {
        return {
          next: () => Promise.reject(new AiProviderError('ai_not_configured', 'AI provider is not configured')),
        }
      },
    }
  }
}

export class FakeAiProvider implements AiProvider {
  readonly kind = 'fake'
  readonly calls: { messages: AiChatMessage[]; options?: AiRequestOptions }[] = []
  chunks: string[] = ['پاسخ ', 'آزمایشی ', 'دستیار.']
  failWith: Error | null = null

  isConfigured(): boolean {
    return true
  }

  async *streamChat(messages: AiChatMessage[], options?: AiRequestOptions): AsyncIterable<string> {
    this.calls.push({ messages, options })
    if (this.failWith) throw this.failWith
    for (const chunk of this.chunks) {
      yield chunk
    }
  }
}

export type OpenAiCompatibleOptions = {
  baseUrl: string
  model: string
  apiKey: string
  timeoutMs: number
  maxTokens: number
  temperature: number
  fetchImpl?: FetchLike
}

function parseSseDataLines(buffer: string): { events: string[]; rest: string } {
  const events: string[] = []
  const normalized = buffer.replace(/\r\n/g, '\n')
  const parts = normalized.split('\n\n')
  const rest = parts.pop() ?? ''
  for (const part of parts) {
    const dataLines: string[] = []
    for (const line of part.split('\n')) {
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart())
      }
    }
    if (dataLines.length > 0) {
      events.push(dataLines.join('\n'))
    }
  }
  return { events, rest }
}

export class OpenAiCompatibleAiProvider implements AiProvider {
  readonly kind = 'openai-compatible'
  private readonly baseUrl: string
  private readonly model: string
  private readonly apiKey: string
  private readonly timeoutMs: number
  private readonly maxTokens: number
  private readonly temperature: number
  private readonly fetchImpl: FetchLike

  constructor(options: OpenAiCompatibleOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '')
    this.model = options.model
    this.apiKey = options.apiKey
    this.timeoutMs = options.timeoutMs
    this.maxTokens = options.maxTokens
    this.temperature = options.temperature
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  isConfigured(): boolean {
    return Boolean(this.baseUrl && this.model && this.apiKey)
  }

  async *streamChat(messages: AiChatMessage[], options: AiRequestOptions = {}): AsyncIterable<string> {
    if (!this.isConfigured()) {
      throw new AiProviderError('ai_not_configured', 'AI provider is not configured')
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    const abortFromCaller = () => controller.abort()
    if (options.signal) {
      if (options.signal.aborted) controller.abort()
      else options.signal.addEventListener('abort', abortFromCaller, { once: true })
    }

    try {
      let response: Response
      try {
        response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.model,
            messages,
            stream: true,
            max_tokens: options.maxTokens ?? this.maxTokens,
            temperature: options.temperature ?? this.temperature,
          }),
          signal: controller.signal,
        })
      } catch (error) {
        if (controller.signal.aborted) {
          throw new AiProviderError('ai_timeout', 'AI provider request timed out')
        }
        throw new AiProviderError(
          'ai_network_error',
          error instanceof Error ? error.message : 'AI provider request failed',
        )
      }

      if (!response.ok) {
        throw new AiProviderError('ai_upstream_error', `AI provider returned ${response.status}`, response.status)
      }
      if (!response.body) {
        throw new AiProviderError('ai_empty_response', 'AI provider returned no body')
      }

      const contentType = response.headers.get('content-type') ?? ''
      if (contentType.includes('application/json')) {
        const payload = (await response.json()) as {
          choices?: { message?: { content?: string } }[]
        }
        const content = payload.choices?.[0]?.message?.content
        if (typeof content === 'string' && content.length > 0) yield content
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const parsed = parseSseDataLines(buffer)
          buffer = parsed.rest
          for (const data of parsed.events) {
            if (data === '[DONE]') return
            if (!data.startsWith('{')) continue
            try {
              const payload = JSON.parse(data) as {
                choices?: { delta?: { content?: unknown }; message?: { content?: unknown } }[]
              }
              const delta = payload.choices?.[0]?.delta?.content ?? payload.choices?.[0]?.message?.content
              if (typeof delta === 'string' && delta.length > 0) yield delta
            } catch {
              // Ignore malformed keep-alive or partial chunks.
            }
          }
        }
        if (buffer.trim().startsWith('data:')) {
          const data = buffer.trim().slice(5).trim()
          if (data && data !== '[DONE]' && data.startsWith('{')) {
            try {
              const payload = JSON.parse(data) as { choices?: { delta?: { content?: unknown } }[] }
              const delta = payload.choices?.[0]?.delta?.content
              if (typeof delta === 'string' && delta.length > 0) yield delta
            } catch {
              // Ignore trailing malformed chunk.
            }
          }
        }
      } catch (error) {
        if (controller.signal.aborted) {
          throw new AiProviderError('ai_timeout', 'AI provider request timed out')
        }
        throw error instanceof AiProviderError
          ? error
          : new AiProviderError('ai_stream_error', error instanceof Error ? error.message : 'AI stream failed')
      } finally {
        reader.releaseLock()
      }
    } finally {
      clearTimeout(timer)
      options.signal?.removeEventListener('abort', abortFromCaller)
    }
  }
}

export function createAiProvider(config: AppConfig, fetchImpl?: FetchLike): AiProvider {
  if (!config.AI_API_KEY || !config.AI_MODEL) {
    return new UnconfiguredAiProvider()
  }
  return new OpenAiCompatibleAiProvider({
    baseUrl: config.AI_BASE_URL,
    model: config.AI_MODEL,
    apiKey: config.AI_API_KEY,
    timeoutMs: config.AI_TIMEOUT_MS,
    maxTokens: config.AI_MAX_TOKENS,
    temperature: config.AI_TEMPERATURE,
    fetchImpl,
  })
}
