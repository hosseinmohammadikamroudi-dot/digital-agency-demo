import {
  errorResponseSchema,
  fileDownloadResponseSchema,
  messageSchema,
  orderCreateSchema,
  orderFileCreateSchema,
  orderFileSchema,
  orderListQuerySchema,
  orderMessageCreateSchema,
  orderResponseSchema,
  orderStatusUpdateSchema,
  ordersResponseSchema,
  paymentConfirmResponseSchema,
  paymentCreateResponseSchema,
  paymentCreateSchema,
} from '@agency/shared'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import {
  addOrderFile,
  addOrderMessage,
  createOrderDirect,
  findOrderForAuth,
  getOrder,
  getOrderFileDownloadUrl,
  listOrders,
  updateOrderStatus,
} from '../services/orders.service'
import { getLatestOrderEventSeq, listOrderEventsAfterSeq } from '../services/order-events.service'
import { confirmManualPayment, createOrderPayment } from '../services/payments.service'
import { openRealtimeStream } from '../services/realtime-stream.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

function requestMeta(request: FastifyRequest): { ip?: string; userAgent?: string } {
  return {
    ip: request.ip,
    userAgent: typeof request.headers['user-agent'] === 'string' ? request.headers['user-agent'] : undefined,
  }
}
const fileParamsSchema = idParamsSchema.extend({ fileId: z.string().uuid() })
const paymentParamsSchema = idParamsSchema.extend({ paymentId: z.string().uuid() })
const messageResponseSchema = z.object({ message: messageSchema })
const streamQuerySchema = z.object({
  lastEventId: z.coerce.number().int().min(0).optional(),
})
const fileResponseSchema = z.object({ file: orderFileSchema })

export function registerOrderRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'ثبت سفارش از برآورد یا ورودی مستقیم',
        security: [{ bearerAuth: [] }],
        body: orderCreateSchema,
        response: {
          201: orderResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const order = await createOrderDirect(app.deps, requireAuth(request), request.body)
      return reply.code(201).send({ order })
    },
  )

  server.get(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'فهرست سفارش‌ها (مشتری: سفارش‌های خود؛ مدیر: همه سفارش‌ها)',
        security: [{ bearerAuth: [] }],
        querystring: orderListQuerySchema,
        response: {
          200: ordersResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => listOrders(app.deps, requireAuth(request), request.query),
  )

  server.get(
    '/:id',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'جزئیات کامل سفارش',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: orderResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({ order: await getOrder(app.deps, requireAuth(request), request.params.id) }),
  )

  server.get(
    '/:id/stream',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'جریان SSE رویدادهای سفارش (گفت‌وگو، وضعیت، پرداخت و سند) با پشتیبانی Last-Event-ID',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        querystring: streamQuerySchema,
        response: {
          401: errorResponseSchema,
          404: errorResponseSchema,
          429: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const auth = requireAuth(request)
      const order = await findOrderForAuth(app.deps, auth, request.params.id)
      await openRealtimeStream(app.deps, request, reply, {
        userId: auth.user.id,
        subscribe: (handler) => app.deps.events.subscribeOrder(order.id, handler),
        replay: async (afterSeq) =>
          (await listOrderEventsAfterSeq(app.deps, order.id, afterSeq)).map((event) => ({
            id: event.seq,
            event: 'order_event',
            data: { event },
          })),
        getLatestSeq: () => getLatestOrderEventSeq(app.deps, order.id),
        mapEvent: (event) => ({ id: event.id, event: event.event, data: event.data }),
      })
      return reply
    },
  )

  server.patch(
    '/:id/status',
    {
      preHandler: app.requirePermission('orders'),
      schema: {
        tags: ['Orders'],
        summary: 'تغییر وضعیت سفارش (کارشناس/مدیر)',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: orderStatusUpdateSchema,
        response: {
          200: orderResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      order: await updateOrderStatus(
        app.deps,
        requireAuth(request),
        request.params.id,
        request.body,
        requestMeta(request),
      ),
    }),
  )

  server.post(
    '/:id/messages',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'ارسال پیام در گفت‌وگوی سفارش',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: orderMessageCreateSchema,
        response: {
          201: messageResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const message = await addOrderMessage(app.deps, requireAuth(request), request.params.id, request.body.body)
      return reply.code(201).send({ message })
    },
  )

  server.post(
    '/:id/files',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'ثبت فایل آپلودشده روی سفارش',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: orderFileCreateSchema,
        response: {
          201: fileResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const file = await addOrderFile(app.deps, requireAuth(request), request.params.id, request.body)
      return reply.code(201).send({ file })
    },
  )

  server.post(
    '/:id/payments',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Payments'],
        summary: 'ایجاد درخواست پرداخت برای سفارش',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: paymentCreateSchema,
        response: {
          201: paymentCreateResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          502: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await createOrderPayment(app.deps, requireAuth(request), request.params.id, request.body)
      return reply.code(201).send(result)
    },
  )

  server.post(
    '/:id/payments/:paymentId/confirm',
    {
      preHandler: app.requirePermission('orders'),
      schema: {
        tags: ['Payments'],
        summary: 'تأیید پرداخت دستی توسط کارشناس (فقط پرداخت‌های manual)',
        security: [{ bearerAuth: [] }],
        params: paymentParamsSchema,
        response: {
          200: paymentConfirmResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      order: await confirmManualPayment(
        app.deps,
        requireAuth(request),
        request.params.id,
        request.params.paymentId,
        requestMeta(request),
      ),
    }),
  )

  server.get(
    '/:id/files/:fileId/download',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Orders'],
        summary: 'دریافت لینک موقت دانلود فایل سفارش',
        security: [{ bearerAuth: [] }],
        params: fileParamsSchema,
        response: {
          200: fileDownloadResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) =>
      getOrderFileDownloadUrl(app.deps, requireAuth(request), request.params.id, request.params.fileId),
  )
}
