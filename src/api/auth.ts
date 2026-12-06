// 认证接口

import { Router } from "express"
import { success } from "../core/result.ts"
import { validateBody } from "../middleware/validate.ts"
import { loginSchema } from "../schemas/auth.ts"
import type { LoginUserInput } from "../schemas/auth.ts"
import { registerSchema } from "../schemas/user.ts"
import type { RegisterUserInput } from "../schemas/user.ts"
import { loginUser, registerUser } from "../services/auth.ts"
import { writeResponseHeaders } from "../utils/response-header.ts"

export const authRouter = Router()

// POST /auth/register：注册用户
authRouter.post("/auth/register", validateBody(registerSchema, "注册参数不合法"), async (req, res) => {
  const user = await registerUser(req.body as RegisterUserInput)
  res.status(201).json(success(user, "注册成功"))
})

// POST /auth/login：登录并签发访问令牌
authRouter.post("/auth/login", validateBody(loginSchema, "登录参数不合法"), async (req, res) => {
  const { accessToken, ...responseBody } = await loginUser(req.body as LoginUserInput)
  writeResponseHeaders(res, {
    Authorization: `Bearer ${accessToken}`,
    "Cache-Control": "no-store",
  })
  res.json(success(responseBody, "登录成功"))
})
