// 用户数据结构

import { z } from "zod"
import type { UserStatus } from "../enums/user-status.ts"

export interface RegisterUserResponse {
  id: number
  username: string
  nickname: string
  email: string | null
  status: UserStatus
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

// 注册请求参数规则
export const registerSchema = z
  .object({
    username: z.string().trim().min(3).max(50),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    nickname: z.string().trim().max(50).optional(),
    email: z.string().trim().email().max(254).optional(),
  })
  .refine((input) => input.password === input.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  })

export type RegisterUserInput = z.infer<typeof registerSchema>
