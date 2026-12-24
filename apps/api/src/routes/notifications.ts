import {
  errorResponseSchema,
  notificationListQuerySchema,
  notificationReadAllResponseSchema,
  notificationResponseSchema,
  notificationsResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import {
  getLatestNotificationSeq,
  listNotifications,
  listNotificationsAfterSeq,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notifications.service'
import { openRealtimeStream } from '../services/realtime-stream.service'

const idParamsSchema = z.object({ id: z.string().uuid() })
const streamQuerySchema = z.object({
  lastEventId: z.coerce.number().int().min(0).optional(),
})

export function registerNotificationRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Notifications'],
        summary: 'فهرست اعلان‌های کاربر جاری',
        security: [{ bearerAuth: [] }],
        querystring: notificationListQuerySchema,
        response: {
          200: notificationsResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => listNotifications(app.deps, requireAuth(request).user.id, request.query),
  )

  server.post(
    '/read-all',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Notifications'],
        summary: 'خواندن همه اعلان‌های کاربر جاری',
        security: [{ bearerAuth: [] }],
        response: {
          200: notificationReadAllResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await markAllNotificationsRead(app.deps, requireAuth(request).user.id)
      return { ok: true as const, unreadCount: 0 as const }
    },
  )

  server.post(
    '/:id/read',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Notifications'],
        summary: 'علامت‌گذاری یک اعلان به‌عنوان خوانده‌شده',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: notificationResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      notification: await markNotificationRead(app.deps, requireAuth(request).user.id, request.params.id),
    }),
  )

  server.get(
    '/stream',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Notifications'],
        summary: 'جریان SSE اعلان‌های کاربر جاری با پشتیبانی Last-Event-ID',
        security: [{ bearerAuth: [] }],
        querystring: streamQuerySchema,
        response: {
          401: errorResponseSchema,
          429: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const auth = requireAuth(request)
      await openRealtimeStream(app.deps, request, reply, {
        userId: auth.user.id,
        subscribe: (handler) => app.deps.events.subscribeUser(auth.user.id, handler),
        replay: async (afterSeq) =>
          (await listNotificationsAfterSeq(app.deps, auth.user.id, afterSeq)).map((notification) => ({
            id: notification.seq,
            event: 'notification',
            data: { notification },
          })),
        getLatestSeq: () => getLatestNotificationSeq(app.deps, auth.user.id),
        mapEvent: (event) =>
          event.target === 'user' && event.event === 'notification'
            ? { id: event.id, event: event.event, data: event.data }
            : null,
      })
      return reply
    },
  )
}
