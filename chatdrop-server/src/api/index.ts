import { Router } from "express"
import { authRouter } from "./auth.ts"
import { configRouter } from "./config.ts"
import { usersRouter } from "./users.ts"

// 路由汇总：新接口模块在这里挂一行

export const apiRouter = Router()

apiRouter.use(configRouter)
apiRouter.use(authRouter)
apiRouter.use(usersRouter)