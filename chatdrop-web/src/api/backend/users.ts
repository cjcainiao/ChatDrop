// 后台用户接口

import request from "@/utils/request.ts"

// 统一分页响应结构
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

// 用户列表项
export interface BackendUserItem {
  id: number
  username: string
  nickname: string
  email: string | null
  status: number
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

// 用户列表查询参数
export interface BackendUserQueryParams {
  page?: number
  pageSize?: number
  keyword?: string
  status?: number
}

// GET /backend/users：获取后台用户列表
export function getBackendUsers(params?: BackendUserQueryParams): Promise<PageResult<BackendUserItem>> {
  return request.get<PageResult<BackendUserItem>>("/backend/users", { params })
}
