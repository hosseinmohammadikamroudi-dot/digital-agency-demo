import type { AppConfig } from '../../config/env'
import { FarapayamakSmsProvider } from './farapayamak'
import { KavenegarSmsProvider } from './kavenegar'
import { MockSmsProvider, type FetchLike, type SmsProvider } from './types'

export function createSmsProvider(config: AppConfig, fetchImpl?: FetchLike): SmsProvider {
  if (config.SMS_PROVIDER === 'kavenegar') {
    return new KavenegarSmsProvider({
      apiKey: config.KAVENEGAR_API_KEY as string,
      sender: config.KAVENEGAR_SENDER,
      fetchImpl,
    })
  }
  if (config.SMS_PROVIDER === 'farapayamak') {
    return new FarapayamakSmsProvider({
      username: config.FARAPAYAMAK_USERNAME as string,
      password: config.FARAPAYAMAK_PASSWORD as string,
      from: config.FARAPAYAMAK_FROM as string,
      fetchImpl,
    })
  }
  return new MockSmsProvider()
}

export * from './types'
export { FarapayamakSmsProvider } from './farapayamak'
export { KavenegarSmsProvider } from './kavenegar'
