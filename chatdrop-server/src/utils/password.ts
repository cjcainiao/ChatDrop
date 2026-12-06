// 密码哈希与校验工具

import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"

const ALGORITHM = "scrypt"
const KEY_LENGTH = 64
const SALT_LENGTH = 16
const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const SCRYPT_MAX_MEMORY = 64 * 1024 * 1024

// 使用随机盐执行 scrypt 派生
function deriveKey(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      KEY_LENGTH,
      { N: n, r, p, maxmem: SCRYPT_MAX_MEMORY },
      (err, key) => {
        if (err) reject(err)
        else resolve(key)
      },
    )
  })
}

// 生成带算法参数和随机盐的密码哈希
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH)
  const key = await deriveKey(password, salt, SCRYPT_N, SCRYPT_R, SCRYPT_P)
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("base64url")}$${key.toString("base64url")}`
}

// 按哈希中保存的参数重新派生并做恒定时间比较
export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const parts = passwordHash.split("$")
  if (parts.length !== 6) return false

  const [algorithm, nText, rText, pText, saltText, hashText] = parts
  if (
    algorithm !== ALGORITHM ||
    nText === undefined ||
    rText === undefined ||
    pText === undefined ||
    saltText === undefined ||
    hashText === undefined
  ) {
    return false
  }

  const n = Number(nText)
  const r = Number(rText)
  const p = Number(pText)
  if (
    !Number.isInteger(n) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    n < 2 ||
    r < 1 ||
    p < 1 ||
    !Number.isInteger(Math.log2(n))
  ) {
    return false
  }

  // 限制数据库中被篡改的参数，避免校验时消耗过多资源
  if (n > 1_048_576 || r > 32 || p > 16) return false

  const salt = Buffer.from(saltText, "base64url")
  const expected = Buffer.from(hashText, "base64url")
  if (salt.byteLength !== SALT_LENGTH || expected.byteLength !== KEY_LENGTH) return false

  try {
    const actual = await deriveKey(password, salt, n, r, p)
    return timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}