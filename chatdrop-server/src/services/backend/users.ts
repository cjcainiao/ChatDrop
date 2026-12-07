// 后台用户业务逻辑

import { Conflict, NotFound } from "../../core/exceptions.ts"
import type { PageResult } from "../../core/result.ts"
import type { UserStatus } from "../../enums/user-status.ts"
import {
  createBackendUser,
  deleteBackendUser,
  findBackendUserById,
  findBackendUserIdByEmail,
  findBackendUserIdByUsername,
  findBackendUsers,
  updateBackendUser,
} from "../../repositories/backend/users.ts"
import type {
  BackendUserItem,
  BackendUserQueryInput,
  CreateBackendUserInput,
  UpdateBackendUserInput,
} from "../../schemas/backend/users.ts"
import { hashPassword } from "../../utils/password.ts"

function toIsoString(val: string | Date | null): string | null {
  if (val === null) return null
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

function formatUserItem(u: {
  id: number
  username: string
  nickname: string
  email: string | null
  status: number
  last_login_at: string | Date | null
  created_at: string | Date
  updated_at: string | Date
}): BackendUserItem {
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    email: u.email,
    status: u.status as UserStatus,
    lastLoginAt: toIsoString(u.last_login_at),
    createdAt: toIsoString(u.created_at) ?? "",
    updatedAt: toIsoString(u.updated_at) ?? "",
  }
}

// 获取用户列表
export async function getBackendUserList(input: BackendUserQueryInput): Promise<PageResult<BackendUserItem>> {
  const page = input.page
  const pageSize = input.pageSize
  const offset = (page - 1) * pageSize

  const { users, total } = await findBackendUsers({
    offset,
    limit: pageSize,
    keyword: input.keyword,
    status: input.status,
  })

  return {
    list: users.map(formatUserItem),
    total,
    page,
    pageSize,
  }
}

// 获取单个用户详情
export async function getBackendUserDetail(id: number): Promise<BackendUserItem> {
  const user = await findBackendUserById(id)
  if (!user) {
    throw new NotFound("用户不存在")
  }
  return formatUserItem(user)
}

// 新增后台用户
export async function createBackendUserItem(input: CreateBackendUserInput): Promise<BackendUserItem> {
  const existingUsernameId = await findBackendUserIdByUsername(input.username)
  if (existingUsernameId !== null) {
    throw new Conflict("用户名已被使用")
  }

  if (input.email) {
    const existingEmailId = await findBackendUserIdByEmail(input.email)
    if (existingEmailId !== null) {
      throw new Conflict("邮箱已被使用")
    }
  }

  const hashedPassword = await hashPassword(input.password)

  const newUser = await createBackendUser({
    username: input.username,
    password: hashedPassword,
    nickname: input.nickname || input.username,
    email: input.email || null,
    status: input.status,
  })

  return formatUserItem(newUser)
}

// 修改后台用户
export async function updateBackendUserItem(id: number, input: UpdateBackendUserInput): Promise<BackendUserItem> {
  const existing = await findBackendUserById(id)
  if (!existing) {
    throw new NotFound("用户不存在")
  }

  if (input.email && input.email.toLowerCase() !== (existing.email || "").toLowerCase()) {
    const conflictId = await findBackendUserIdByEmail(input.email)
    if (conflictId !== null && conflictId !== id) {
      throw new Conflict("邮箱已被其他用户使用")
    }
  }

  const updateData: {
    nickname?: string
    email?: string | null
    password?: string
    status?: number
  } = {}

  if (input.nickname !== undefined) updateData.nickname = input.nickname
  if (input.email !== undefined) updateData.email = input.email
  if (input.status !== undefined) updateData.status = input.status
  if (input.password) {
    updateData.password = await hashPassword(input.password)
  }

  const updated = await updateBackendUser(id, updateData)
  if (!updated) {
    throw new NotFound("用户不存在或更新失败")
  }

  return formatUserItem(updated)
}

// 删除后台用户
export async function deleteBackendUserItem(id: number): Promise<void> {
  const existing = await findBackendUserById(id)
  if (!existing) {
    throw new NotFound("用户不存在")
  }

  await deleteBackendUser(id)
}
