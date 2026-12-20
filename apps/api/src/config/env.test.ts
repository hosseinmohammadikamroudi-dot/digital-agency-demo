import { describe, expect, it } from 'vitest'
import { loadConfig } from './env'

describe('loadConfig', () => {
  it('provides development defaults', () => {
    const config = loadConfig({})
    expect(config).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      API_PREFIX: '/api/v1',
      SMS_PROVIDER: 'mock',
      EXPOSE_OTP_IN_DEV: false,
      CORS_ORIGIN: ['http://localhost:5173'],
    })
  })

  it('parses comma separated CORS origins and booleans', () => {
    const config = loadConfig({
      CORS_ORIGIN: 'https://agency.ir, https://www.agency.ir',
      S3_FORCE_PATH_STYLE: 'false',
      EXPOSE_OTP_IN_DEV: 'true',
    })
    expect(config.CORS_ORIGIN).toEqual(['https://agency.ir', 'https://www.agency.ir'])
    expect(config.S3_FORCE_PATH_STYLE).toBe(false)
    expect(config.EXPOSE_OTP_IN_DEV).toBe(true)
  })

  it('requires SMS credentials for real providers', () => {
    expect(() => loadConfig({ SMS_PROVIDER: 'kavenegar' })).toThrow(/KAVENEGAR_API_KEY/)
    expect(() => loadConfig({ SMS_PROVIDER: 'farapayamak' })).toThrow(/FARAPAYAMAK_USERNAME/)
  })

  it('rejects insecure production settings', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', SMS_PROVIDER: 'mock' })).toThrow(/mock/)
    expect(() =>
      loadConfig({
        NODE_ENV: 'production',
        SMS_PROVIDER: 'kavenegar',
        KAVENEGAR_API_KEY: 'key',
        EXPOSE_OTP_IN_DEV: 'true',
      }),
    ).toThrow(/EXPOSE_OTP_IN_DEV/)
  })
})
