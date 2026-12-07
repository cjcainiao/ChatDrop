// 后台用户数据校验与结构定义

import { z } from "zod"
import type { UserStatus } from "../../enums/user-status.ts"
import { USER_STATUS } from "../../enums/user-status.ts"

// 用户列表单条数据响应结构
export interface BackendUserItem {
  id: number
  username: string
  nickname: string
  email: string | null
  status: UserStatus
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

// 用户列表查询参数规则
export const backendUserQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  keyword: z.string().trim().optional(),
  status: z.coerce.number().int().optional(),
})

export type BackendUserQueryInput = z.infer<typeof backendUserQuerySchema>

// 创建后台用户参数规则
export const createBackendUserSchema = z.object({
  username: z.string().trim().min(3, "用户名至少 3 个字符").max(50, "用户名最多 50 个字符"),
  password: z.string().min(8, "密码至少 8 位").max(128, "密码最多 128 位"),
  nickname: z.string().trim().max(50, "昵称最多 50 个字符").optional(),
  email: z.string().trim().email("邮箱格式不正确").max(254, "邮箱最多 254 个字符").optional(),
  status: z.nativeEnum(USER_STATUS).default(USER_STATUS.ACTIVE),
})

export type CreateBackendUserInput = z.infer<typeof createBackendUserSchema>

// 更新后台用户参数规则
export const updateBackendUserSchema = z.object({
  nickname: z.string().trim().max(50, "昵称最多 50 个字符").optional(),
  email: z.string().trim().email("邮箱格式不正确").max(254, "邮箱最多 254 个字符").nullable().optional(),
  password: z.string().min(8, "密码至少 8 位").max(128, "密码最多 128 位").optional(),
  status: z.nativeEnum(USER_STATUS).optional(),
})

export type UpdateBackendUserInput = z.infer<typeof updateBackendUserSchema>

// 路由 ID 参数规则
export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive("用户 ID 必须为正整数"),
})

export type UserIdParamInput = z.infer<typeof userIdParamSchema>
