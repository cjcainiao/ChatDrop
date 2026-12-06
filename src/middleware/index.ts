import express from "express"
import type { Express } from "express"
import { config } from "../core/config.ts"
import { errorHandler, notFoundHandler } from "../core/exceptions.ts"
import { cors } from "./cors.ts"
import { debugLog } from "./debug.ts"

// 中间件装配：这里的顺序就是实际执行顺序

// 路由之前：基础设置 + 全局中间件
export function setupMiddleware(app: Express): void {
  app.set("x-powered-by", false)
  if (config.server.trustProxy) app.set("trust proxy", 1)

  app.use(cors)
  app.use(express.json({ limit: config.server.bodyLimit }))
  app.use(debugLog)
}

// 路由之后：404 与错误出口，顺序不能反
export function setupFallback(app: Express): void {
  app.use(notFoundHandler)
  app.use(errorHandler)
}
