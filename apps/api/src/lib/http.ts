import type { FastifyRequest } from 'fastify'
import { UnauthorizedError } from './errors'
import type { AuthContext } from '../services/auth.service'

export function requireAuth(request: FastifyRequest): AuthContext {
  if (!request.auth) {
    throw new UnauthorizedError()
  }
  return request.auth
}

export const API_VERSION = '0.1.0'
