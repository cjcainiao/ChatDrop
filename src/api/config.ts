import { Router } from "express"
import { config } from "../core/config.ts"
import { success } from "../core/result.ts"

// 配置相关接口

export const configRouter = Router()

// GET /version：只返回版本号
configRouter.get("/version", async (_req, res) => {
  res.json(success(config.app.version))
})
