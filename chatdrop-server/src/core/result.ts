// 统一响应格式：{ code, msg, data }；成功 code = 200

import { RESPONSE_CODE } from "../enums/response-code.ts"
import type { ResponseCode } from "../enums/response-code.ts"

// 响应状态码类型
export type ResultCode = ResponseCode

// 统一响应结构
export interface Result<T = unknown> {
  // 响应状态码
  code: ResultCode
  // 响应提示
  msg: string
  // 响应数据
  data: T | null
}

// 统一分页数据结构
export interface PageResult<T = unknown> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

// 构造成功响应
export function success<T>(data: T | null = null, msg = "ok"): Result<T> {
  return { code: RESPONSE_CODE.SUCCESS, msg, data }
}

// 构造分页成功响应
export function pageSuccess<T>(
  list: T[],
  total: number,
  page: number,
  pageSize: number,
  msg = "ok"
): Result<PageResult<T>> {
  return {
    code: RESPONSE_CODE.SUCCESS,
    msg,
    data: {
      list,
      total,
      page,
      pageSize,
    },
  }
}

// 构造失败响应
export function error(code: ResultCode, msg: string, data: unknown = null): Result {
  return { code, msg, data }
}
