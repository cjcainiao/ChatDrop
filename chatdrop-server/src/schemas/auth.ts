// 认证数据结构

import { z } from "zod"
import type { RegisterUserResponse } from "./user.ts"

// 登录请求参数规则
export const loginSchema = z.object({
  username: z.string().trim().min(3).max(50),
  password: z.string().min(8).max(128),
})

export type LoginUserInput = z.infer<typeof loginSchema>

// 登录成功结果
export interface LoginUserResult {
  accessToken: string
  tokenType: "Bearer"
  expiresIn: number
  user: RegisterUserResponse
}

// 登录成功响应：Token 单独写入响应头
export type LoginUserResponse = Omit<LoginUserResult, "accessToken">
