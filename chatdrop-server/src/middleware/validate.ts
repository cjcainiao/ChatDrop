// 路由参数校验中间件

import type { RequestHandler } from "express"
import type { ZodType } from "zod"
import { BadRequest } from "../core/exceptions.ts"

// 创建通用的请求体校验中间件
export function validateBody<T>(schema: ZodType<T>, message = "请求参数不合法"): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      throw new BadRequest(message, { issues: result.error.issues })
    }

    req.body = result.data
    next()
  }
}

// 创建通用的查询参数校验中间件
export function validateQuery<T>(schema: ZodType<T>, message = "查询参数不合法"): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.query)
    if (!result.success) {
      throw new BadRequest(message, { issues: result.error.issues })
    }

    res.locals.query = result.data
    next()
  }
}

// 创建通用的路径参数校验中间件
export function validateParams<T>(schema: ZodType<T>, message = "路径参数不合法"): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.params)
    if (!result.success) {
      throw new BadRequest(message, { issues: result.error.issues })
    }

    res.locals.params = result.data
    next()
  }
}
