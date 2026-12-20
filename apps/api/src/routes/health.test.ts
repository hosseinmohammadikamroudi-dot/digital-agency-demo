import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTestApp } from '../test/helpers'

let app: FastifyInstance

beforeAll(async () => {
  app = await createTestApp()
})

afterAll(async () => {
  await app.close()
})

describe('health endpoints', () => {
  it('reports database and redis as healthy', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' })
    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.status).toBe('ok')
    expect(body.version).toBe('0.1.0')
    expect(body.uptimeSeconds).toBeGreaterThanOrEqual(0)
    expect(body.checks.database.ok).toBe(true)
    expect(body.checks.redis.ok).toBe(true)
    expect(typeof body.checks.database.latencyMs).toBe('number')
    expect(typeof body.checks.redis.latencyMs).toBe('number')
  })

  it('answers liveness and readiness probes', async () => {
    const live = await app.inject({ method: 'GET', url: '/health/live' })
    expect(live.statusCode).toBe(200)
    expect(live.json()).toEqual({ status: 'ok' })

    const ready = await app.inject({ method: 'GET', url: '/health/ready' })
    expect(ready.statusCode).toBe(200)
    expect(ready.json().status).toBe('ok')
  })
})

describe('API documentation', () => {
  it('serves the OpenAPI document with documented routes', async () => {
    const response = await app.inject({ method: 'GET', url: '/docs/json' })
    expect(response.statusCode).toBe(200)
    const document = response.json()
    expect(document.openapi).toBe('3.0.3')
    expect(document.info.title).toBe('Digital Agency Platform API')
    expect(document.components.securitySchemes.bearerAuth).toBeDefined()
    expect(document.paths['/health']).toBeDefined()
    expect(document.paths['/api/v1/auth/otp/request']).toBeDefined()
    expect(document.paths['/api/v1/catalog/services']).toBeDefined()
    expect(document.paths['/api/v1/quotes/calculate']).toBeDefined()
    expect(document.paths['/api/v1/orders/{id}/payments']).toBeDefined()
  })
})

describe('error handling', () => {
  it('returns a structured error for unknown routes', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/does-not-exist' })
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({
      error: { code: 'not_found', message: 'مسیر موردنظر پیدا نشد.' },
    })
  })

  it('returns validation errors with details', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: [] },
    })
    expect(response.statusCode).toBe(400)
    const body = response.json()
    expect(body.error.code).toBe('validation_error')
    expect(Array.isArray(body.error.details)).toBe(true)
    expect(body.error.details.length).toBeGreaterThan(0)
  })
})
