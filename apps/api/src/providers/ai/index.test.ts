import { describe, expect, it } from 'vitest'
import { OpenAiCompatibleAiProvider } from './index'

function sseResponse(parts: string[]): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) controller.enqueue(encoder.encode(part))
      controller.close()
    },
  })
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } })
}

describe('OpenAiCompatibleAiProvider', () => {
  it('streams OpenAI-compatible SSE deltas split across network chunks', async () => {
    let capturedUrl = ''
    let capturedBody: Record<string, unknown> | null = null
    const fetchImpl: typeof fetch = async (input, init) => {
      capturedUrl = String(input)
      capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>
      return sseResponse([
        'data: {"choices":[{"delta":{"content":"سلام "}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"دنیا"}}]}\n\ndata: [DO',
        'NE]\n\n',
      ])
    }
    const provider = new OpenAiCompatibleAiProvider({
      baseUrl: 'https://ai.example.test/v1/',
      model: 'test-model',
      apiKey: 'secret-key',
      timeoutMs: 5000,
      maxTokens: 300,
      temperature: 0.2,
      fetchImpl,
    })
    expect(provider.isConfigured()).toBe(true)
    const chunks: string[] = []
    for await (const chunk of provider.streamChat([{ role: 'user', content: 'سلام' }])) {
      chunks.push(chunk)
    }
    expect(chunks.join('')).toBe('سلام دنیا')
    expect(capturedUrl).toBe('https://ai.example.test/v1/chat/completions')
    expect(capturedBody).toMatchObject({
      model: 'test-model',
      stream: true,
      max_tokens: 300,
      temperature: 0.2,
      messages: [{ role: 'user', content: 'سلام' }],
    })
  })

  it('throws an upstream error for non-ok responses', async () => {
    const fetchImpl: typeof fetch = async () => new Response('nope', { status: 500 })
    const provider = new OpenAiCompatibleAiProvider({
      baseUrl: 'https://ai.example.test/v1',
      model: 'test-model',
      apiKey: 'secret-key',
      timeoutMs: 5000,
      maxTokens: 300,
      temperature: 0.2,
      fetchImpl,
    })
    await expect(async () => {
      for await (const chunk of provider.streamChat([{ role: 'user', content: 'سلام' }])) {
        void chunk
      }
    }).rejects.toMatchObject({ code: 'ai_upstream_error', status: 500 })
  })
})
