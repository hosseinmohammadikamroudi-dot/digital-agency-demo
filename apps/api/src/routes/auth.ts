import {
  errorResponseSchema,
  logoutResponseSchema,
  otpRequestResponseSchema,
  otpRequestSchema,
  otpVerifyResponseSchema,
  otpVerifySchema,
  updateProfileSchema,
  userResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { requireAuth } from '../lib/http'
import { getUser, logout, requestOtp, updateProfile, verifyOtp } from '../services/auth.service'

export function registerAuthRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/otp/request',
    {
      config: {
        rateLimit: {
          max: app.deps.config.OTP_IP_RATE_LIMIT_MAX,
          timeWindow: '1 hour',
          keyGenerator: (request) => `otp-ip:${request.ip}`,
        },
      },
      schema: {
        tags: ['Auth'],
        summary: 'درخواست کد تأیید پیامکی',
        body: otpRequestSchema,
        response: {
          200: otpRequestResponseSchema,
          400: errorResponseSchema,
          429: errorResponseSchema,
          502: errorResponseSchema,
        },
      },
    },
    async (request) => requestOtp(app.deps, request.body.phone),
  )

  server.post(
    '/otp/verify',
    {
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
      schema: {
        tags: ['Auth'],
        summary: 'تأیید کد پیامکی و ورود',
        body: otpVerifySchema,
        response: {
          200: otpVerifyResponseSchema,
          400: errorResponseSchema,
          403: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request) =>
      verifyOtp(app.deps, request.body, {
        ip: request.ip,
        userAgent: request.headers['user-agent'],
      }),
  )

  server.post(
    '/logout',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Auth'],
        summary: 'خروج از حساب کاربری',
        security: [{ bearerAuth: [] }],
        response: {
          200: logoutResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await logout(app.deps, requireAuth(request))
      return { ok: true as const }
    },
  )

  server.get(
    '/me',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Auth'],
        summary: 'دریافت اطلاعات کاربر جاری',
        security: [{ bearerAuth: [] }],
        response: {
          200: userResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => ({ user: getUser(requireAuth(request)) }),
  )

  server.patch(
    '/me',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Auth'],
        summary: 'ویرایش پروفایل کاربر جاری',
        security: [{ bearerAuth: [] }],
        body: updateProfileSchema,
        response: {
          200: userResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      user: await updateProfile(app.deps, requireAuth(request), request.body),
    }),
  )
}
