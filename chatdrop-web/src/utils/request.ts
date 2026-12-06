// Axios 请求封装：统一基础地址、超时、错误处理与响应解包

import axios from "axios"
import type { AxiosRequestConfig } from "axios"

// 后端统一响应结构
export interface ApiResponse<T> {
  code: number
  msg: string
  data: T | null
}

// 统一请求错误
export class RequestError extends Error {
  readonly code: number
  readonly data: unknown

  constructor(message: string, code: number, data: unknown = null) {
    super(message)
    this.name = "RequestError"
    this.code = code
    this.data = data
  }
}

// 请求实例；可通过 VITE_API_BASE_URL 覆盖后端地址
export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15_000,
})

// 将 Axios 错误转换为统一错误
function normalizeRequestError(error: unknown): RequestError {
  if (error instanceof RequestError) return error

  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const response = error.response?.data
    return new RequestError(
      response?.msg || error.message || "请求失败",
      response?.code || error.response?.status || 0,
      response?.data,
    )
  }

  return new RequestError(error instanceof Error ? error.message : "请求失败", 0)
}

// 发送请求并返回响应中的 data
async function requestData<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await axiosInstance.request<ApiResponse<T>>(config)
    const result = response.data

    if (result.code < 200 || result.code >= 300) {
      throw new RequestError(result.msg || "请求失败", result.code, result.data)
    }

    return result.data as T
  } catch (error) {
    throw normalizeRequestError(error)
  }
}

type RequestConfig = Omit<AxiosRequestConfig, "url" | "method">

// 通用请求方法
export const request = {
  get<T>(url: string, config: RequestConfig = {}) {
    return requestData<T>({ ...config, url, method: "GET" })
  },

  post<T>(url: string, data?: unknown, config: RequestConfig = {}) {
    return requestData<T>({ ...config, url, method: "POST", data })
  },

  put<T>(url: string, data?: unknown, config: RequestConfig = {}) {
    return requestData<T>({ ...config, url, method: "PUT", data })
  },

  patch<T>(url: string, data?: unknown, config: RequestConfig = {}) {
    return requestData<T>({ ...config, url, method: "PATCH", data })
  },

  delete<T>(url: string, config: RequestConfig = {}) {
    return requestData<T>({ ...config, url, method: "DELETE" })
  },
}

export default request
