import type { ErrorRequestHandler, RequestHandler } from "express"
import { RESPONSE_CODE } from "../enums/response-code.ts"
import type { ResponseCode } from "../enums/response-code.ts"
import { config } from "./config.ts"
import { logger } from "./logger.ts"
import { error } from "./result.ts"
import type { Result } from "./result.ts"

// 统一异常体系：业务代码 throw 这些错误，全局错误中间件统一转成 JSON

export type ErrorDetails = Record<string, unknown>

export class AppError extends Error {
  readonly statusCode: number
  readonly code: ResponseCode
  readonly details: ErrorDetails | undefined
  readonly isOperational: boolean

  constructor(
    statusCode: number,
    code: ResponseCode,
    message: string,
    details?: ErrorDetails,
    isOperational = true,
  ) {
    super(message)
    this.name = new.target.name
    this.statusCode = statusCode
    this.code = code
    this.details = details
    this.isOperational = isOperational
    Error.captureStackTrace(this, new.target)
  }
}

export class BadRequest extends AppError {
  constructor(message = "请求参数不合法", details?: ErrorDetails) {
    super(RESPONSE_CODE.BAD_REQUEST, RESPONSE_CODE.BAD_REQUEST, message, details)
  }
}

export class Unauthorized extends AppError {
  constructor(message = "未认证", details?: ErrorDetails) {
    super(RESPONSE_CODE.UNAUTHORIZED, RESPONSE_CODE.UNAUTHORIZED, message, details)
  }
}

export class Forbidden extends AppError {
  constructor(message = "无权限", details?: ErrorDetails) {
    super(RESPONSE_CODE.FORBIDDEN, RESPONSE_CODE.FORBIDDEN, message, details)
  }
}

export class NotFound extends AppError {
  constructor(message = "资源不存在", details?: ErrorDetails) {
    super(RESPONSE_CODE.NOT_FOUND, RESPONSE_CODE.NOT_FOUND, message, details)
  }
}

export class Conflict extends AppError {
  constructor(message = "资源冲突", details?: ErrorDetails) {
    super(RESPONSE_CODE.CONFLICT, RESPONSE_CODE.CONFLICT, message, details)
  }
}

export class TooManyRequests extends AppError {
  constructor(message = "请求过于频繁", details?: ErrorDetails) {
    super(RESPONSE_CODE.TOO_MANY_REQUESTS, RESPONSE_CODE.TOO_MANY_REQUESTS, message, details)
  }
}

export class NotImplemented extends AppError {
  constructor(message = "功能尚未实现", details?: ErrorDetails) {
    super(RESPONSE_CODE.NOT_IMPLEMENTED, RESPONSE_CODE.NOT_IMPLEMENTED, message, details)
  }
}

// 非预期错误：对外只返回“服务器内部错误”，细节只进日志
export class Internal extends AppError {
  constructor(message = "服务器内部错误", details?: ErrorDetails) {
    super(RESPONSE_CODE.INTERNAL_ERROR, RESPONSE_CODE.INTERNAL_ERROR, message, details, false)
  }
}

// 转成统一响应体；非 AppError 一律按 500 处理
export function toErrorBody(err: unknown): { status: number; body: Result } {
  if (err instanceof AppError) {
    return { status: err.statusCode, body: error(err.code, err.message, err.details ?? null) }
  }

  return {
    status: RESPONSE_CODE.INTERNAL_ERROR,
    body: error(RESPONSE_CODE.INTERNAL_ERROR, "服务器内部错误"),
  }
}

// 404 兜底：挂在所有路由之后
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFound(`路由不存在：${req.method} ${req.originalUrl}`))
}

// 错误出口：必须 4 个参数，Express 靠 fn.length 识别
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err)

  const { status, body } = toErrorBody(err)

  // 调试模式才把堆栈返回给客户端
  if (config.debug && status >= 500 && err instanceof Error) {
    body.data = { stack: err.stack }
  }

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl} -> ${status}`, err)
  else logger.warn(`${req.method} ${req.originalUrl} -> ${status} ${body.msg}`)

  res.status(status).json(body)
}
