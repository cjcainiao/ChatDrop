// 入口：装配 Express 应用，连接数据库并启动服务

import type { Server } from "node:http"
import express from "express"
import { apiRouter } from "./api/index.ts"
import { config } from "./core/config.ts"
import { logger } from "./core/logger.ts"
import { success } from "./core/result.ts"
import { closeDatabase, connectDatabase } from "./db/client.ts"
import { setupFallback, setupMiddleware } from "./middleware/index.ts"

const SHUTDOWN_TIMEOUT_MS = 10_000
const app = express()

// 基础设置与全局中间件
setupMiddleware(app)

// 健康检查
app.get("/health", async (_req, res) => {
  res.json(success("ok"))
})

// 业务路由
app.use(config.server.apiPrefix || "/", apiRouter)

// 404 与错误出口
setupFallback(app)

function listen(): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(config.server.port)

    const onError = (err: Error): void => reject(err)
    server.once("error", onError)
    server.once("listening", () => {
      server.off("error", onError)
      resolve(server)
    })
  })
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) reject(err)
      else resolve()
    })
  })
}

async function start(): Promise<void> {
  await connectDatabase()
  logger.info("数据库连接成功", { driver: config.database.driver })

  const server = await listen()
  logger.info(`服务已启动 http://localhost:${config.server.port}`, {
    name: config.app.name,
    logLevel: config.log.level,
  })

  let shuttingDown = false

  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) return
    shuttingDown = true

    logger.info(`收到 ${signal}，正在关闭服务`)
    const timer = setTimeout(() => {
      logger.error("关闭服务超时，强制退出")
      process.exit(1)
    }, SHUTDOWN_TIMEOUT_MS)
    timer.unref()

    try {
      await closeServer(server)
      await closeDatabase()
      logger.info("服务和数据库连接已关闭")
    } catch (err) {
      logger.error("关闭服务失败", err)
      process.exitCode = 1
    } finally {
      clearTimeout(timer)
    }
  }

  process.once("SIGINT", () => void shutdown("SIGINT"))
  process.once("SIGTERM", () => void shutdown("SIGTERM"))
}

try {
  await start()
} catch (err) {
  logger.error("服务启动失败", err)
  await closeDatabase().catch((closeErr: unknown) => {
    logger.error("关闭数据库连接失败", closeErr)
  })
  process.exitCode = 1
}