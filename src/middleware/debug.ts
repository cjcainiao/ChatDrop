import type { RequestHandler } from "express"
import { config } from "../core/config.ts"
import { logger } from "../core/logger.ts"
import { getClientIp, getClientIps } from "../utils/ip.ts"

// 调试模式日志：仅在 config.debug 为 true 时输出请求详情

const SENSITIVE = ["password", "confirmpassword", "passwd", "token", "authorization", "secret", "cookie"]

// 敏感字段打码，避免把密码/token 写进日志
function mask(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(mask)

  if (value !== null && typeof value === "object") {
    const source = value as Record<string, unknown>
    const result: Record<string, unknown> = {}

    for (const [key, item] of Object.entries(source)) {
      result[key] = SENSITIVE.includes(key.toLowerCase()) ? "***" : mask(item)
    }

    return result
  }

  return value
}

export const debugLog: RequestHandler = (req, res, next) => {
  if (!config.debug) return next()

  const startedAt = process.hrtime.bigint()
  const url = `${req.protocol}://${req.get("host")}${req.originalUrl}`

  const detail: Record<string, unknown> = {
    method: req.method,
    url,
    ip: getClientIp(req),
  }

  const chain = getClientIps(req)
  if (chain.length > 1) detail.forwardedFor = chain.join(" > ")

  if (Object.keys(req.query).length > 0) detail.query = req.query
  if (Object.keys(req.params).length > 0) detail.params = req.params
  if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
    detail.body = mask(req.body)
  }

  logger.debug("请求", detail)

  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1e6

    logger.debug("响应", {
      method: req.method,
      url,
      status: res.statusCode,
      ms: Number(ms.toFixed(1)),
    })
  })

  next()
}
