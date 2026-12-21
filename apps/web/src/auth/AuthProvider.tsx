import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { OtpVerifyResponse, Permission, UpdateProfileInput, User } from '@agency/shared'
import { clearToken, getToken, setToken, setUnauthorizedHandler } from '../lib/api/client'
import { authApi } from '../lib/api/endpoints'
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext'
import { hasPermission as checkPermission, isAdminUser } from './permissions'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<AuthStatus>(() => (getToken() ? 'loading' : 'anonymous'))
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const off = setUnauthorizedHandler(() => {
      clearToken()
      setUser(null)
      setStatus('anonymous')
      queryClient.clear()
    })
    return off
  }, [queryClient])

  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    authApi
      .me()
      .then(({ user: current }) => {
        if (cancelled) return
        setUser(current)
        setStatus('authenticated')
      })
      .catch(() => {
        if (cancelled) return
        clearToken()
        setUser(null)
        setStatus('anonymous')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(
    (result: OtpVerifyResponse) => {
      setToken(result.token)
      setUser(result.user)
      setStatus('authenticated')
      queryClient.clear()
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* the local session is cleared even when the server is unreachable */
    }
    clearToken()
    setUser(null)
    setStatus('anonymous')
    queryClient.clear()
  }, [queryClient])

  const refreshUser = useCallback(async () => {
    try {
      const { user: current } = await authApi.me()
      setUser(current)
      setStatus('authenticated')
    } catch {
      clearToken()
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    const { user: updated } = await authApi.updateProfile(input)
    setUser(updated)
    return updated
  }, [])

  const hasPermission = useCallback((permission: Permission) => checkPermission(user, permission), [user])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAdmin: isAdminUser(user),
      hasPermission,
      login,
      logout,
      refreshUser,
      updateProfile,
    }),
    [status, user, hasPermission, login, logout, refreshUser, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
