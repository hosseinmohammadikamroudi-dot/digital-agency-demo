export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details?: unknown

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export class BadRequestError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(400, code, message, details)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'برای ادامه باید وارد حساب کاربری شوید.', details?: unknown) {
    super(401, 'unauthorized', message, details)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'شما به این بخش دسترسی ندارید.', details?: unknown) {
    super(403, 'forbidden', message, details)
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'مورد درخواستی پیدا نشد.', details?: unknown) {
    super(404, 'not_found', message, details)
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(409, code, message, details)
  }
}

export class TooManyRequestsError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(429, code, message, details)
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(503, code, message, details)
  }
}

export class BadGatewayError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(502, code, message, details)
  }
}
