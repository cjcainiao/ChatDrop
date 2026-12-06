// 请求响应码

export const RESPONSE_CODE = {
  // 成功
  SUCCESS: 200,
  // 请求参数错误
  BAD_REQUEST: 400,
  // 未认证
  UNAUTHORIZED: 401,
  // 无权限
  FORBIDDEN: 403,
  // 资源不存在
  NOT_FOUND: 404,
  // 资源冲突
  CONFLICT: 409,
  // 请求过于频繁
  TOO_MANY_REQUESTS: 429,
  // 服务器内部错误
  INTERNAL_ERROR: 500,
  // 功能尚未实现
  NOT_IMPLEMENTED: 501,
} as const

// 所有允许的响应码
export type ResponseCode = (typeof RESPONSE_CODE)[keyof typeof RESPONSE_CODE]
