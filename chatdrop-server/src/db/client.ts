// 创建并管理 SQLite、MySQL、PostgreSQL 的统一数据库连接

import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import knex from "knex"
import type { Knex } from "knex"
import { config, databaseConnection } from "../core/config.ts"

function createKnexConfig(): Knex.Config {
  const pool = { ...config.database.pool }

  if (databaseConnection.driver === "sqlite") {
    // SQLite 首次连接前确保数据库文件所在目录存在
    mkdirSync(dirname(databaseConnection.file), { recursive: true })
    return {
      client: "better-sqlite3",
      connection: { filename: databaseConnection.file },
      pool,
      useNullAsDefault: true,
    }
  }

  return {
    client: databaseConnection.driver === "mysql" ? "mysql2" : "pg",
    connection: databaseConnection.url,
    pool,
  }
}

export const db = knex(createKnexConfig())

export async function connectDatabase(): Promise<void> {
  await db.raw("select 1")
}

export async function closeDatabase(): Promise<void> {
  await db.destroy()
}
