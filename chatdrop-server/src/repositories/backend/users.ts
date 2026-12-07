// 后台用户管理数据持久化

import { config } from "../../core/config.ts"
import { db } from "../../db/client.ts"
import type { NewUserRecord, UserRecord } from "../user.ts"

const USERS_TABLE = "users"

export interface BackendUserQueryParams {
  offset: number
  limit: number
  keyword?: string
  status?: number
}

export interface UpdateUserData {
  nickname?: string
  email?: string | null
  password?: string
  status?: number
}

// 查询用户列表并统计总数
export async function findBackendUsers(params: BackendUserQueryParams): Promise<{ users: UserRecord[]; total: number }> {
  const query = db<UserRecord>(USERS_TABLE)

  if (params.keyword) {
    const kw = `%${params.keyword}%`
    query.where((builder) => {
      builder.whereLike("username", kw).orWhereLike("nickname", kw).orWhereLike("email", kw)
    })
  }

  if (params.status !== undefined) {
    query.where("status", params.status)
  }

  const countQuery = query.clone().count<{ total: number | string }>("id as total").first()

  const listQuery = query
    .clone()
    .select("id", "username", "nickname", "email", "status", "last_login_at", "created_at", "updated_at")
    .orderBy("id", "desc")
    .offset(params.offset)
    .limit(params.limit)

  const [countResult, users] = await Promise.all([countQuery, listQuery])
  const total = Number(countResult?.total ?? 0)

  return { users, total }
}

// 根据 ID 获取单个用户详情
export async function findBackendUserById(id: number): Promise<UserRecord | null> {
  const user = await db<UserRecord>(USERS_TABLE)
    .select("id", "username", "nickname", "email", "status", "last_login_at", "created_at", "updated_at")
    .where({ id })
    .first()
  return user ?? null
}

// 用户名按不区分大小写查询
export async function findBackendUserIdByUsername(username: string): Promise<number | null> {
  const user = await db<{ id: number }>(USERS_TABLE)
    .select("id")
    .whereRaw("lower(username) = ?", [username.toLowerCase()])
    .first()
  return user?.id ?? null
}

// 邮箱按不区分大小写查询
export async function findBackendUserIdByEmail(email: string): Promise<number | null> {
  const user = await db<{ id: number }>(USERS_TABLE)
    .select("id")
    .whereRaw("lower(email) = ?", [email.toLowerCase()])
    .first()
  return user?.id ?? null
}

// 创建后台用户
export async function createBackendUser(input: NewUserRecord): Promise<UserRecord> {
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

  const user = await findBackendUserById(id)
  if (user === null) throw new Error("创建用户后未查询到记录")
  return user
}

// 更新后台用户信息
export async function updateBackendUser(id: number, data: UpdateUserData): Promise<UserRecord | null> {
  const affected = await db(USERS_TABLE).where({ id }).update(data)
  if (affected === 0) return null
  return findBackendUserById(id)
}

// 删除后台用户
export async function deleteBackendUser(id: number): Promise<boolean> {
  const affected = await db(USERS_TABLE).where({ id }).delete()
  return affected > 0
}
