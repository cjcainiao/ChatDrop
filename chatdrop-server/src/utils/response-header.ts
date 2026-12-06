// 响应头写入工具

import type { Response } from "express"

export type ResponseHeaderValue = string | number | readonly string[]

// 批量写入响应头
export function writeResponseHeaders(
  res: Response,
  headers: Record<string, ResponseHeaderValue>,
): void {
  for (const [name, value] of Object.entries(headers)) {
    res.setHeader(name, value)
  }
}