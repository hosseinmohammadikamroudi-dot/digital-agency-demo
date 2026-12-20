import {
  errorResponseSchema,
  messageSchema,
  orderCreateSchema,
  orderFileCreateSchema,
  orderFileSchema,
  orderListQuerySchema,
  orderMessageCreateSchema,
  orderResponseSchema,
  orderStatusUpdateSchema,
  ordersResponseSchema,
  paymentCreateResponseSchema,
  paymentCreateSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import {
  addOrderFile,
  addOrderMessage,
  createOrderDirect,
  getOrder,
  listOrders,
  updateOrderStatus,
} from '../services/orders.service'
import { createOrderPayment } from '../services/payments.service'

const idParamsSchema = z.object({ id: z.string().uuid() })
const messageResponseSchema = z.object({ message: messageSchema })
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
      order: await updateOrderStatus(app.deps, requireAuth(request), request.params.id, request.body),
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
}
