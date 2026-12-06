// 读取并校验项目配置与环境变量

import { readFileSync } from "node:fs"
import { isAbsolute, resolve } from "node:path"
import { fileURLToPath } from "node:url"

// 读取根目录 config.json：首次 import 时加载一次并校验，之后全局共享

export type LogLevel = "debug" | "info" | "warn" | "error"
export type LogFormat = "text" | "json"
export type DatabaseDriver = "sqlite" | "mysql" | "postgres"

export type DatabaseConnection =
  | { driver: "sqlite"; file: string }
  | { driver: "mysql" | "postgres"; url: string }

export interface DatabasePoolConfig {
  min: number
  max: number
  acquireTimeoutMillis: number
  idleTimeoutMillis: number
}

export interface JwtConfig {
  secret: string
}

export interface AppConfig {
  debug: boolean
  database: {
    driver: DatabaseDriver
    pool: DatabasePoolConfig
  }
  app: {
    name: string
    version: string
    description: string
  }
  server: {
    port: number
    apiPrefix: string
    bodyLimit: string
    trustProxy: boolean
    allowOrigins: string[]
  }
  log: {
    level: LogLevel
    format: LogFormat
    color: boolean | "auto"
    file: string
    fileLevel: LogLevel
    fileMaxSize: string | number
    maxFiles: number
  }
}

const CONFIG_URL = new URL("../../config.json", import.meta.url)
const PROJECT_ROOT = fileURLToPath(new URL("../../", import.meta.url))
const DATABASE_DRIVERS = ["sqlite", "mysql", "postgres"] as const
const LEVELS = ["debug", "info", "warn", "error"] as const
const FORMATS = ["text", "json"] as const

function fail(message: string): never {
  throw new Error(`[config] ${message}（文件：${CONFIG_URL.pathname}）`)
}

// ---------- 读取 ----------

function readJson(): Record<string, unknown> {
  let raw: string

  try {
    raw = readFileSync(CONFIG_URL, "utf8")
  } catch {
    fail("找不到 config.json，请在项目根目录创建它")
  }

  // 去掉 UTF-8 BOM，否则 JSON.parse 报错
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw

  try {
    const parsed = JSON.parse(text) as unknown
    if (typeof parsed !== "object" || parsed === null) fail("config.json 顶层必须是对象")
    return parsed as Record<string, unknown>
  } catch (err) {
    if (err instanceof SyntaxError) fail(`config.json 不是合法 JSON：${err.message}`)
    throw err
  }
}

const data = readJson()

// 按 "log.file" 这样的路径取值
function read(path: string): unknown {
  let value: unknown = data

  for (const key of path.split(".")) {
    if (typeof value !== "object" || value === null) return undefined
    value = (value as Record<string, unknown>)[key]
  }

  return value
}

// ---------- 校验器 ----------

function text(path: string, fallback?: string): string {
  const value = read(path) ?? fallback
  if (typeof value !== "string" || (fallback === undefined && value.trim() === "")) {
    fail(`${path} 必填，且必须是非空字符串`)
  }
  return value
}

function integer(path: string, min: number, max: number, fallback?: number): number {
  const value = read(path) ?? fallback
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    fail(`${path} 必须是 ${min}~${max} 的整数，当前：${JSON.stringify(value)}`)
  }
  return value
}

function pick<T extends string>(path: string, values: readonly T[], fallback?: T): T {
  const value = read(path) ?? fallback
  if (typeof value === "string" && (values as readonly string[]).includes(value)) return value as T
  fail(`${path} 只能是 ${values.join(" / ")}，当前：${JSON.stringify(value)}`)
}

function flag(path: string, fallback?: boolean): boolean {
  const value = read(path) ?? fallback
  if (typeof value !== "boolean") fail(`${path} 必须是布尔值，当前：${JSON.stringify(value)}`)
  return value
}

// 不写或留空 = 不加前缀（路由挂根路径）；写了必须以 / 开头
function apiPrefix(path: string): string {
  const value = read(path)
  if (value === undefined || value === "") return ""

  if (typeof value !== "string" || !value.startsWith("/")) {
    fail(`${path} 必须以 / 开头（不写或留空表示不加前缀），当前：${JSON.stringify(value)}`)
  }

  return value.replace(/\/+$/, "")
}

function colorMode(path: string): boolean | "auto" {
  const value = read(path) ?? "auto"
  if (value === "auto" || typeof value === "boolean") return value
  fail(`${path} 只能是 auto / true / false，当前：${JSON.stringify(value)}`)
}

function sizeValue(path: string): string | number {
  const value = read(path) ?? 0
  if (typeof value === "string" || typeof value === "number") return value
  fail(`${path} 必须是数字（字节）或 "5MB" / "512kb" 这类字符串`)
}

// 字符串数组；不写时用 fallback
function stringArray(path: string, fallback: string[]): string[] {
  const value = read(path)
  if (value === undefined) return fallback

  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.trim() === "")) {
    fail(`${path} 必须是字符串数组，例如 ["*"] 或 ["https://a.com"]`)
  }

  return value as string[]
}

// ---------- 数据库连接 ----------

function environment(name: string): string {
  const value = process.env[name]?.trim()
  if (value === undefined || value === "") {
    throw new Error(`[config] 缺少环境变量 ${name}`)
  }
  return value
}
// JWT 密钥只从环境变量读取，并校验 HS256 所需的最小长度
function resolveJwtSecret(): string {
  const secret = environment("JWT_SECRET")
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("[config] 环境变量 JWT_SECRET 至少需要 32 字节")
  }
  return secret
}

function parseDatabaseUrl(driver: "mysql" | "postgres"): string {
  const name = driver === "mysql" ? "MYSQL_DATABASE_URL" : "POSTGRES_DATABASE_URL"
  const value = environment(name)

  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`[config] 环境变量 ${name} 不是合法的数据库连接 URL`)
  }

  const protocols = driver === "mysql" ? ["mysql:"] : ["postgres:", "postgresql:"]
  if (!protocols.includes(url.protocol) || url.hostname === "" || url.username === "" || url.password === "") {
    throw new Error(`[config] 环境变量 ${name} 必须是包含用户名和密码的 ${driver} 连接 URL`)
  }

  if (url.pathname === "" || url.pathname === "/") {
    throw new Error(`[config] 环境变量 ${name} 必须包含数据库名`)
  }

  return value
}

function resolveDatabasePool(): DatabasePoolConfig {
  const min = integer("database.pool.min", 0, 1000, 0)
  const max = integer("database.pool.max", 1, 1000, 10)
  if (min > max) fail("database.pool.min 不能大于 database.pool.max")

  return {
    min,
    max,
    acquireTimeoutMillis: integer("database.pool.acquireTimeoutMillis", 1, 600_000, 10_000),
    idleTimeoutMillis: integer("database.pool.idleTimeoutMillis", 1, 3_600_000, 30_000),
  }
}

function resolveDatabaseConnection(driver: DatabaseDriver): DatabaseConnection {
  if (driver === "sqlite") {
    const file = environment("SQLITE_DATABASE_FILE")
    return { driver, file: isAbsolute(file) ? file : resolve(PROJECT_ROOT, file) }
  }

  return { driver, url: parseDatabaseUrl(driver) }
}

// ---------- 校验并导出 ----------

export const config: AppConfig = Object.freeze({
  debug: flag("debug", false),
  database: {
    driver: pick("database.driver", DATABASE_DRIVERS, "sqlite"),
    pool: resolveDatabasePool(),
  },
  app: {
    name: text("app.name"),
    version: text("app.version"),
    description: text("app.description", ""),
  },
  server: {
    port: integer("server.port", 1, 65535),
    apiPrefix: apiPrefix("server.apiPrefix"),
    bodyLimit: text("server.bodyLimit"),
    trustProxy: flag("server.trustProxy"),
    allowOrigins: stringArray("server.allowOrigins", []),
  },
  log: {
    level: pick("log.level", LEVELS),
    format: pick("log.format", FORMATS, "text"),
    color: colorMode("log.color"),
    file: text("log.file", ""),
    fileLevel: pick("log.fileLevel", LEVELS, "info"),
    fileMaxSize: sizeValue("log.fileMaxSize"),
    maxFiles: integer("log.maxFiles", 0, 1_000_000, 5),
  },
})

export const databaseConnection = resolveDatabaseConnection(config.database.driver)

export const jwtConfig: JwtConfig = Object.freeze({
  secret: resolveJwtSecret(),
})
