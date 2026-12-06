// 认证业务

import { jwtConfig } from "../core/config.ts"
import { Conflict, Forbidden, Unauthorized } from "../core/exceptions.ts"
import { USER_STATUS } from "../enums/user-status.ts"
import type { UserStatus } from "../enums/user-status.ts"
import {
  findLoginUserByUsername,
  updateUserLastLoginAt,
} from "../repositories/auth.ts"
import { createUser, findUserIdByEmail, findUserIdByUsername } from "../repositories/user.ts"
import type { UserRecord } from "../repositories/user.ts"
import type { LoginUserInput, LoginUserResult } from "../schemas/auth.ts"
import type { RegisterUserInput, RegisterUserResponse } from "../schemas/user.ts"
import { DEFAULT_JWT_EXPIRES_IN, DEFAULT_JWT_EXPIRES_IN_SECONDS, signJwt } from "../utils/jwt.ts"
import { hashPassword, verifyPassword } from "../utils/password.ts"

const INVALID_CREDENTIALS_MESSAGE = "用户名或密码错误"

// 数据库时间统一转换为 ISO 字符串
function toIsoString(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

// 校验数据库返回的状态值
function readStatus(value: number): UserStatus {
  if (value !== USER_STATUS.DISABLED && value !== USER_STATUS.ACTIVE && value !== USER_STATUS.LOCKED) {
    throw new Error(`无效的用户状态：${value}`)
  }
  return value
}

// 将数据库记录转换为接口用户数据
function toUserResponse(user: UserRecord): RegisterUserResponse {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    email: user.email,
    status: readStatus(user.status),
    lastLoginAt: user.last_login_at === null ? null : toIsoString(user.last_login_at),
    createdAt: toIsoString(user.created_at),
    updatedAt: toIsoString(user.updated_at),
  }
}

// 识别并发写入时数据库返回的唯一约束错误
function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false

  const { code, errno } = err as { code?: unknown; errno?: unknown }
  return code === "23505" || code === "ER_DUP_ENTRY" || code === "SQLITE_CONSTRAINT_UNIQUE" || errno === 1062
}

// 注册用户：校验唯一性、哈希密码并创建账号
export async function registerUser(input: RegisterUserInput): Promise<RegisterUserResponse> {
  const email = input.email ?? null
  const [usernameId, emailId] = await Promise.all([
    findUserIdByUsername(input.username),
    email === null ? Promise.resolve(null) : findUserIdByEmail(email),
  ])

  if (usernameId !== null) throw new Conflict("用户名已存在")
  if (emailId !== null) throw new Conflict("邮箱已注册")

  const password = await hashPassword(input.password)

  try {
    const user = await createUser({
      username: input.username,
      password,
      nickname: input.nickname ?? "",
      email,
      status: USER_STATUS.ACTIVE,
    })
    return toUserResponse(user)
  } catch (err) {
    if (isUniqueViolation(err)) throw new Conflict("用户名或邮箱已存在")
    throw err
  }
}

// 登录用户：校验密码和状态、签发 JWT 并刷新最后登录时间
export async function loginUser(input: LoginUserInput): Promise<LoginUserResult> {
  const loginUserRecord = await findLoginUserByUsername(input.username)
  if (loginUserRecord === null) throw new Unauthorized(INVALID_CREDENTIALS_MESSAGE)

  const passwordValid = await verifyPassword(input.password, loginUserRecord.password)
  if (!passwordValid) throw new Unauthorized(INVALID_CREDENTIALS_MESSAGE)

  const status = readStatus(loginUserRecord.status)
  if (status === USER_STATUS.DISABLED) throw new Forbidden("账号已禁用")
  if (status === USER_STATUS.LOCKED) throw new Forbidden("账号已锁定")

  const accessToken = await signJwt(
    { username: loginUserRecord.username },
    jwtConfig.secret,
    { subject: String(loginUserRecord.id), expiresIn: DEFAULT_JWT_EXPIRES_IN },
  )
  const user = await updateUserLastLoginAt(loginUserRecord.id, new Date())

  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn: DEFAULT_JWT_EXPIRES_IN_SECONDS,
    user: toUserResponse(user),
  }
}
