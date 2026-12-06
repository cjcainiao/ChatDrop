import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { config } from "./config.ts"
import type { LogFormat, LogLevel } from "./config.ts"

// 通用日志：控制台 + 文件（可按大小滚动），设置来自 core/config.ts 加载的 config.json

export type { LogFormat, LogLevel }

export type LogContext = Record<string, unknown>

export interface Logger {
  debug(message: string, ...rest: unknown[]): void
  info(message: string, ...rest: unknown[]): void
  warn(message: string, ...rest: unknown[]): void
  error(message: string, ...rest: unknown[]): void
  child(bindings: LogContext): Logger
}

interface ErrorPayload {
  name: string
  message: string
  stack?: string
  cause?: string
}

const LEVELS: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 }

const COLORS: Record<LogLevel, string> = {
  debug: "\u001b[90m",
  info: "\u001b[36m",
  warn: "\u001b[33m",
  error: "\u001b[31m",
}
const RESET = "\u001b[0m"

const ROOT = fileURLToPath(new URL("../../", import.meta.url))

// ---------- 设置 ----------

// 支持数字（字节）或 "5MB" / "512kb" 这类写法；非法值回落到 fallback
function parseSize(value: unknown, fallback: number): number {
  if (typeof value === "number") return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback
  if (typeof value !== "string" || value.trim() === "") return fallback

  const match = /^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i.exec(value.trim())
  const amount = match?.[1]
  if (match === null || amount === undefined) return fallback

  const unit = (match[2] ?? "b").toLowerCase()
  const factor = unit === "kb" ? 1024 : unit === "mb" ? 1024 ** 2 : unit === "gb" ? 1024 ** 3 : 1
  return Math.floor(Number(amount) * factor)
}

const SETTINGS = config.log
const THRESHOLD = LEVELS[SETTINGS.level]
const FILE_THRESHOLD = LEVELS[SETTINGS.fileLevel]

// 文件路径：相对路径按项目根解析；空字符串表示只输出控制台
const FILE_PATH = SETTINGS.file === "" ? null : resolve(ROOT, SETTINGS.file)
// 单文件上限（字节）；0 表示不限，永不滚动
const FILE_MAX_SIZE = parseSize(SETTINGS.fileMaxSize, 0)
const MAX_FILES = SETTINGS.maxFiles

if (FILE_PATH !== null) {
  try {
    mkdirSync(dirname(FILE_PATH), { recursive: true })
  } catch (err) {
    process.stderr.write(`[logger] 无法创建日志目录：${(err as Error).message}\n`)
  }
}

function currentFileSize(): number {
  if (FILE_PATH === null) return 0
  try {
    return statSync(FILE_PATH).size
  } catch {
    return 0
  }
}

// 当前文件已写字节数，内存计数避免每条日志都 statSync
let fileSize = currentFileSize()

// ---------- 值转换 ----------

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0")
}

// 本地时间，毫秒精度
function timestamp(date: Date): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  return `${day} ${time}.${pad(date.getMilliseconds(), 3)}`
}

function isPlainObject(value: unknown): value is LogContext {
  if (typeof value !== "object" || value === null) return false
  const proto = Object.getPrototypeOf(value) as object | null
  return proto === Object.prototype || proto === null
}

// 字符串裸写，其余转 JSON；无法序列化时退回 String()
function renderValue(value: unknown): string {
  if (typeof value === "string") return /[\s"=]/.test(value) ? JSON.stringify(value) : value
  if (value === null || typeof value === "number" || typeof value === "boolean") return String(value)

  try {
    const json = JSON.stringify(value)
    return json === undefined ? String(value) : json
  } catch {
    return String(value)
  }
}

function toErrorPayload(err: Error): ErrorPayload {
  const payload: ErrorPayload = { name: err.name, message: err.message }
  if (err.stack) payload.stack = err.stack
  if (err.cause instanceof Error) payload.cause = `${err.cause.name}: ${err.cause.message}`
  return payload
}

// 纯对象进 context，Error 单独收集，其余当标量
function splitArgs(rest: unknown[]): { context: LogContext; scalars: string[]; errors: Error[] } {
  const context: LogContext = {}
  const scalars: string[] = []
  const errors: Error[] = []

  for (const item of rest) {
    if (item instanceof Error) errors.push(item)
    else if (isPlainObject(item)) Object.assign(context, item)
    else scalars.push(renderValue(item))
  }

  return { context, scalars, errors }
}

function useColor(stream: NodeJS.WriteStream): boolean {
  if (SETTINGS.color === true) return true
  if (SETTINGS.color === false) return false
  return stream.isTTY === true
}

// ---------- 渲染 ----------

function renderText(
  level: LogLevel,
  date: Date,
  message: string,
  context: LogContext,
  scalars: string[],
  errors: Error[],
  color: boolean,
): string[] {
  const tag = level.toUpperCase().padEnd(5)
  const title = color ? `${COLORS[level]}${tag}${RESET}` : tag

  const head = [`${timestamp(date)} ${title} ${message}`]
  if (scalars.length > 0) head.push(scalars.join(" "))

  const fields = Object.entries(context).map(([key, value]) => `${key}=${renderValue(value)}`)
  if (fields.length > 0) head.push(fields.join(" "))

  const lines = [head.join(" ")]

  // 错误块统一缩进
  for (const err of errors) {
    const body = err.stack ?? `${err.name}: ${err.message}`
    for (const line of body.split("\n")) lines.push(`    ${line}`)

    if (err.cause instanceof Error) {
      lines.push(`    Caused by: ${err.cause.name}: ${err.cause.message}`)
    }
  }

  return lines
}

function renderJson(
  level: LogLevel,
  date: Date,
  message: string,
  context: LogContext,
  scalars: string[],
  errors: Error[],
): string[] {
  const record: Record<string, unknown> = { time: date.toISOString(), level, msg: message }

  if (scalars.length > 0) record.detail = scalars.join(" ")
  for (const [key, value] of Object.entries(context)) record[key] = value

  const [first, ...others] = errors
  if (first) record.err = others.length === 0 ? toErrorPayload(first) : [first, ...others].map(toErrorPayload)

  try {
    return [JSON.stringify(record)]
  } catch {
    // 无法序列化时退化成最小字段
    return [JSON.stringify({ time: record.time, level, msg: message, note: "context not serializable" })]
  }
}

function render(
  level: LogLevel,
  date: Date,
  message: string,
  ctx: LogContext,
  scalars: string[],
  errors: Error[],
  color: boolean,
): string {
  return SETTINGS.format === "json"
    ? renderJson(level, date, message, ctx, scalars, errors).join("\n")
    : renderText(level, date, message, ctx, scalars, errors, color).join("\n")
}

// ---------- 文件滚动 ----------

let fileWriteFailed = false

// app.log → app.log.1 → app.log.2 …，超出 maxFiles 的最旧文件被丢弃
function rotate(): void {
  if (FILE_PATH === null) return

  try {
    if (MAX_FILES <= 0) {
      // 不保留历史：直接清空重写
      writeFileSync(FILE_PATH, "", "utf8")
      fileSize = 0
      return
    }

    for (let index = MAX_FILES - 1; index >= 1; index--) {
      const from = `${FILE_PATH}.${index}`
      if (existsSync(from)) renameSync(from, `${FILE_PATH}.${index + 1}`)
    }

    if (existsSync(FILE_PATH)) renameSync(FILE_PATH, `${FILE_PATH}.1`)
    fileSize = 0
  } catch (err) {
    process.stderr.write(`[logger] 日志滚动失败：${(err as Error).message}\n`)
    fileSize = currentFileSize()
  }
}

// 文件写入用同步追加：每条一次 write，进程退出/崩溃都不会丢日志
function writeFile(text: string): void {
  if (FILE_PATH === null) return

  const line = `${text}\n`
  const bytes = Buffer.byteLength(line, "utf8")

  if (FILE_MAX_SIZE > 0 && fileSize > 0 && fileSize + bytes > FILE_MAX_SIZE) rotate()

  try {
    appendFileSync(FILE_PATH, line, "utf8")
    fileSize += bytes
  } catch (err) {
    // 写失败只提示一次，不让日志系统把业务拖挂
    if (!fileWriteFailed) {
      fileWriteFailed = true
      process.stderr.write(`[logger] 写入日志文件失败：${(err as Error).message}\n`)
    }
  }
}

// ---------- 输出 ----------

function emit(level: LogLevel, bindings: LogContext, message: string, rest: unknown[]): void {
  const toConsole = LEVELS[level] >= THRESHOLD
  const toFile = FILE_PATH !== null && LEVELS[level] >= FILE_THRESHOLD
  if (!toConsole && !toFile) return

  const stream = level === "warn" || level === "error" ? process.stderr : process.stdout
  const date = new Date()
  const { context, scalars, errors } = splitArgs(rest)
  const merged: LogContext = { ...bindings, ...context }

  if (toConsole) {
    stream.write(`${render(level, date, message, merged, scalars, errors, useColor(stream))}\n`)
  }

  if (toFile) {
    writeFile(render(level, date, message, merged, scalars, errors, false))
  }
}

function createLogger(bindings: LogContext = {}): Logger {
  return {
    debug: (message, ...rest) => emit("debug", bindings, message, rest),
    info: (message, ...rest) => emit("info", bindings, message, rest),
    warn: (message, ...rest) => emit("warn", bindings, message, rest),
    error: (message, ...rest) => emit("error", bindings, message, rest),
    child: (extra) => createLogger({ ...bindings, ...extra }),
  }
}

// ---------- 导出 ----------

export const logger: Logger = createLogger()

// 具名导出：import { info } from "./core/logger.ts"
export const debug = (message: string, ...rest: unknown[]): void => logger.debug(message, ...rest)
export const info = (message: string, ...rest: unknown[]): void => logger.info(message, ...rest)
export const warn = (message: string, ...rest: unknown[]): void => logger.warn(message, ...rest)
export const error = (message: string, ...rest: unknown[]): void => logger.error(message, ...rest)

export function isLevelEnabled(level: LogLevel): boolean {
  return LEVELS[level] >= THRESHOLD
}

export function currentFormat(): LogFormat {
  return SETTINGS.format
}

// 当前日志文件路径，未启用为 null
export function logFilePath(): string | null {
  return FILE_PATH
}

// 当前生效的单文件上限（字节），0 表示不限
export function logFileMaxSize(): number {
  return FILE_MAX_SIZE
}

export default logger
