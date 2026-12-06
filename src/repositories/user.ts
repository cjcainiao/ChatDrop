// 用户数据持久化

import { config } from "../core/config.ts"
import { db } from "../db/client.ts"
import type { UserStatus } from "../enums/user-status.ts"

const USERS_TABLE = "users"

export interface NewUserRecord {
  username: string
  password: string
  nickname: string
  email: string | null
  status: UserStatus
}

export interface UserRecord {
  id: number
  username: string
  nickname: string
  email: string | null
  status: number
  last_login_at: string | Date | null
  created_at: string | Date
  updated_at: string | Date
}

// 用户名按不区分大小写查询
export async function findUserIdByUsername(username: string): Promise<number | null> {
  const user = await db<{ id: number }>(USERS_TABLE)
    .select("id")
    .whereRaw("lower(username) = ?", [username.toLowerCase()])
    .first()
  return user?.id ?? null
}

// 邮箱按不区分大小写查询
export async function findUserIdByEmail(email: string): Promise<number | null> {
  const user = await db<{ id: number }>(USERS_TABLE)
    .select("id")
    .whereRaw("lower(email) = ?", [email.toLowerCase()])
    .first()
  return user?.id ?? null
}

// 创建用户并返回数据库生成的完整记录
export async function createUser(input: NewUserRecord): Promise<UserRecord> {
  let id: number

  if (config.database.driver === "postgres") {
    const rows = await db(USERS_TABLE).insert(input).returning<{ id: number }[]>("id")
    const row = rows[0]
    if (row === undefined) throw new Error("创建用户后未返回主键")
    id = row.id
  } else {
    const ids = await db(USERS_TABLE).insert(input)
    const insertedId = ids[0]
    if (insertedId === undefined) throw new Error("创建用户后未返回主键")
    id = Number(insertedId)
    if (!Number.isInteger(id)) throw new Error("创建用户后返回了无效主键")
  }

  const user = await db<UserRecord>(USERS_TABLE)
    .select("id", "username", "nickname", "email", "status", "last_login_at", "created_at", "updated_at")
    .where({ id })
    .first()
  if (user === undefined) throw new Error("创建用户后未查询到记录")
  return user
}
