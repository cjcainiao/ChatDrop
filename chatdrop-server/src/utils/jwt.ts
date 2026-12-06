// JWT 签发与验证工具

import { jwtVerify, SignJWT } from "jose"
import type { JWTPayload, JWTVerifyOptions as JoseVerifyOptions } from "jose"

const JWT_ALGORITHM = "HS256"
export const DEFAULT_JWT_EXPIRES_IN = "15m"
export const DEFAULT_JWT_EXPIRES_IN_SECONDS = 15 * 60
const MIN_SECRET_BYTES = 32
const textEncoder = new TextEncoder()

export type JwtSecret = string | Uint8Array

export interface JwtSignOptions {
  expiresIn?: string | number | Date
  issuer?: string
  audience?: string | string[]
  subject?: string
  jwtId?: string
  notBefore?: string | number | Date
}

export interface JwtVerifyOptions {
  issuer?: string | string[]
  audience?: string | string[]
  subject?: string
  clockTolerance?: string | number
  maxTokenAge?: string | number
  requiredClaims?: string[]
}

// 字符串密钥按 UTF-8 编码，并限制 HS256 的最小密钥长度
function resolveSecret(secret: JwtSecret): Uint8Array {
  const key = typeof secret === "string" ? textEncoder.encode(secret) : secret
  if (key.byteLength < MIN_SECRET_BYTES) {
    throw new Error(`JWT 密钥至少需要 ${MIN_SECRET_BYTES} 字节`)
  }
  return key
}

// 签发 JWT，默认 15 分钟过期，并始终锁定 HS256
export async function signJwt(
  payload: JWTPayload,
  secret: JwtSecret,
  options: JwtSignOptions = {},
): Promise<string> {
  let token = new SignJWT(payload)
    .setProtectedHeader({ alg: JWT_ALGORITHM, typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(options.expiresIn ?? DEFAULT_JWT_EXPIRES_IN)

  if (options.issuer !== undefined) token = token.setIssuer(options.issuer)
  if (options.audience !== undefined) token = token.setAudience(options.audience)
  if (options.subject !== undefined) token = token.setSubject(options.subject)
  if (options.jwtId !== undefined) token = token.setJti(options.jwtId)
  if (options.notBefore !== undefined) token = token.setNotBefore(options.notBefore)

  return token.sign(resolveSecret(secret))
}

// 验证 JWT 签名和声明，默认要求 iat 与 exp
export async function verifyJwt<T extends JWTPayload = JWTPayload>(
  token: string,
  secret: JwtSecret,
  options: JwtVerifyOptions = {},
): Promise<T> {
  const verifyOptions: JoseVerifyOptions = {
    algorithms: [JWT_ALGORITHM],
    typ: "JWT",
    requiredClaims: options.requiredClaims ?? ["iat", "exp"],
  }

  if (options.issuer !== undefined) verifyOptions.issuer = options.issuer
  if (options.audience !== undefined) verifyOptions.audience = options.audience
  if (options.subject !== undefined) verifyOptions.subject = options.subject
  if (options.clockTolerance !== undefined) verifyOptions.clockTolerance = options.clockTolerance
  if (options.maxTokenAge !== undefined) verifyOptions.maxTokenAge = options.maxTokenAge

  const { payload } = await jwtVerify<T>(token, resolveSecret(secret), verifyOptions)
  return payload
}

