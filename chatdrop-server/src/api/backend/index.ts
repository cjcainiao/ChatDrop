// 后台接口路由汇总

import { Router } from "express"
import { backendUsersRouter } from "./users.ts"

export const backendRouter = Router()

// 统一挂载 /backend 前缀
backendRouter.use("/backend", backendUsersRouter)
