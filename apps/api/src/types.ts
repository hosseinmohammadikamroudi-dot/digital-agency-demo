import type { Permission } from '@agency/shared'
import type { AppDeps } from './services/context'
import type { AuthContext } from './services/auth.service'

declare module 'fastify' {
  interface FastifyInstance {
    deps: AppDeps
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    requirePermission: (permission: Permission) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireAnyPermission: (
      ...permissions: Permission[]
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
  }

  interface FastifyRequest {
    auth: AuthContext | null
  }

  interface FastifyContextConfig {
    audit?: {
      action?: string
      entityType?: string
      entityParam?: string
    }
  }
}
