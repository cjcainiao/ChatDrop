import type { Request } from "express"

// 获取客户端 IP：以 req.ip 为准（它已经按 trust proxy 处理过代理链）

const IPV4_MAPPED = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i

// 把 ::ffff:127.0.0.1 这类 IPv4-mapped 地址还原成 127.0.0.1
export function normalizeIp(ip: string | undefined): string {
  if (!ip) return ""

  const mapped = IPV4_MAPPED.exec(ip)
  if (mapped?.[1]) return mapped[1]

  if (ip === "::1") return "127.0.0.1"

  return ip
}

// 单个 IP
export function getClientIp(req: Request): string {
  return normalizeIp(req.ip) || "unknown"
}

// 完整代理链，最前面是客户端；非 trust proxy 时只有一项
export function getClientIps(req: Request): string[] {
  const chain = req.ips.length > 0 ? req.ips : [req.ip]
  return chain.map(normalizeIp).filter((ip) => ip !== "")
}
