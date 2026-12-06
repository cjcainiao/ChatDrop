import type { RequestHandler } from "express"
import { config } from "../core/config.ts"

// 跨域中间件：按 server.allowOrigins 放行，写 "*" 表示允许所有来源

const ALLOW_ALL = "*"
const ALLOW_METHODS = "GET,POST,PUT,PATCH,DELETE,OPTIONS"
const DEFAULT_HEADERS = "Content-Type,Authorization"
const EXPOSED_HEADERS = "Authorization"

export const cors: RequestHandler = (req, res, next) => {
  const origin = req.get("origin")
  const allowAll = config.server.allowOrigins.includes(ALLOW_ALL)
  const allowed = origin !== undefined && (allowAll || config.server.allowOrigins.includes(origin))

  // 预检请求：不论是否放行都直接结束，避免落到 404
  if (req.method === "OPTIONS") {
    if (allowed) setCorsHeaders(res, allowAll, origin, req)
    res.status(204).end()
    return
  }

  // 无 Origin 或来源未放行：不加跨域头，交给后续处理
  if (!allowed) return next()

  setCorsHeaders(res, allowAll, origin, req)
  next()
}

function setCorsHeaders(
  res: Parameters<RequestHandler>[1],
  allowAll: boolean,
  origin: string | undefined,
  req: Parameters<RequestHandler>[0],
): void {
  res.setHeader("Access-Control-Allow-Origin", allowAll ? ALLOW_ALL : (origin ?? ""))
  res.setHeader("Access-Control-Expose-Headers", EXPOSED_HEADERS)

  // 回显具体来源时，缓存要按 Origin 区分
  if (!allowAll) res.setHeader("Vary", "Origin")

  if (req.method !== "OPTIONS") return

  res.setHeader("Access-Control-Allow-Methods", ALLOW_METHODS)
  res.setHeader("Access-Control-Allow-Headers", req.get("access-control-request-headers") ?? DEFAULT_HEADERS)
  res.setHeader("Access-Control-Max-Age", "86400")
}
