// 登录认证数据持久化

import { config } from "../core/config.ts"
import { db } from "../db/client.ts"
import type { UserRecord } from "./user.ts"

const USERS_TABLE = "users"
const USER_COLUMNS = [
  "id",
  "username",
  "nickname",
  "email",
  "status",
  "last_login_at",
  "created_at",
  "updated_at",
] as const

export interface LoginUserRecord {
  id: number
  username: string
  password: string
  nickname: string
  email: string | null
  status: number
  last_login_at: string | Date | null
  created_at: string | Date
  updated_at: string | Date
}

// 按用户名读取登录认证记录
export async function findLoginUserByUsername(username: string): Promise<LoginUserRecord | null> {
  const user = await db<LoginUserRecord>(USERS_TABLE)
    .select(...USER_COLUMNS, "password")
    .whereRaw("lower(username) = ?", [username.toLowerCase()])
    .first()
  return user ?? null
}

// 更新最后登录时间并返回公开用户记录
export async function updateUserLastLoginAt(id: number, loginAt: Date): Promise<UserRecord> {
  const value = config.database.driver === "sqlite" ? loginAt.toISOString() : loginAt
  const affected = await db(USERS_TABLE).where({ id }).update({ last_login_at: value })
  if (affected === 0) throw new Error("更新最后登录时间时用户不存在")

  const user = await db<UserRecord>(USERS_TABLE)
    .select(...USER_COLUMNS)
    .where({ id })
    .first()
  if (user === undefined) throw new Error("更新最后登录时间后未查询到用户")
  return user
}
