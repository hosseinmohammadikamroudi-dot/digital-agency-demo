import { createContext } from 'react'
import type { Permission, OtpVerifyResponse, UpdateProfileInput, User } from '@agency/shared'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export type AuthContextValue = {
  status: AuthStatus
  user: User | null
  isAdmin: boolean
  hasPermission: (permission: Permission) => boolean
  login: (result: OtpVerifyResponse) => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  updateProfile: (input: UpdateProfileInput) => Promise<User>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
