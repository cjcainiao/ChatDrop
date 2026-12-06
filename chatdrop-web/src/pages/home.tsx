// 根页面：进入时检查后端服务状态

import { useQuery } from "@tanstack/react-query"
import { getHealth } from "../api/health.ts"

function HomePage() {
  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
    retry: false,
  })

  if (healthQuery.isPending) {
    return (
      <main>
        <h1>ChatDrop</h1>
        <p>正在检查后端服务...</p>
      </main>
    )
  }

  if (healthQuery.isError) {
    const message = healthQuery.error instanceof Error ? healthQuery.error.message : "未知错误"

    return (
      <main>
        <h1>ChatDrop</h1>
        <p>后端服务连接失败：{message}</p>
      </main>
    )
  }

  return (
    <main>
      <h1>ChatDrop</h1>
      <p>后端服务状态：{healthQuery.data}</p>
    </main>
  )
}

export default HomePage
