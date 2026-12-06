// 健康检查接口

import request from "../utils/request.ts"

// 检查后端服务是否可用
export function getHealth(): Promise<string> {
  return request.get<string>("/health")
}
