// 请求体校验中间件

import type { RequestHandler } from "express"
import type { ZodType } from "zod"
import { BadRequest } from "../core/exceptions.ts"

// 创建通用的请求体校验中间件
export function validateBody(schema: ZodType, message = "请求参数不合法"): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      throw new BadRequest(message, { issues: result.error.issues })
    }

    // 使用解析后的数据，保留 Schema 的转换结果
    req.body = result.data
    next()
  }
}