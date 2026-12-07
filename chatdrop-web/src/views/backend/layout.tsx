import { useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import BackendSidebar from "@/views/backend/components/sidebar.tsx"
import BackendNavbar from "@/views/backend/components/navbar.tsx"

export default function BackendLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const location = useLocation()

  // 渲染期间直接基于路径变化重置移动端抽屉，无须使用 useEffect 避免级联渲染
  const [prevLocation, setPrevLocation] = useState(location.pathname)
  let isMobileOpen = mobileDrawerOpen
  if (prevLocation !== location.pathname) {
    setPrevLocation(location.pathname)
    setMobileDrawerOpen(false)
    isMobileOpen = false
  }

  return (
    <div className="flex h-screen w-full bg-background text-foreground antialiased overflow-hidden font-sans">
      {/* 移动端遮罩层 */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs md:hidden transition-opacity"
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 桌面端常规侧边栏 */}
      <aside
        className={
          "hidden md:flex border-r border-border bg-card flex-col shrink-0 transition-[width] duration-200 ease-in-out z-20 overflow-hidden " +
          (collapsed ? "w-0 border-r-0" : "w-60")
        }
      >
        <BackendSidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </aside>

      {/* 移动端抽屉侧边栏 */}
      <aside
        className={
          "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col md:hidden shadow-2xl transition-transform duration-300 ease-in-out " +
          (isMobileOpen ? "translate-x-0" : "-translate-x-full")
        }
      >
        <BackendSidebar
          collapsed={false}
          onToggleCollapse={() => setMobileDrawerOpen(false)}
        />
      </aside>

      {/* 右侧区域：顶部历史记录栏 + 内容区 */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="h-11 border-b border-border bg-card shrink-0 z-10">
          <BackendNavbar
            collapsed={collapsed}
            onExpandSidebar={() => {
              if (window.innerWidth < 768) {
                setMobileDrawerOpen((prev) => !prev)
              } else {
                setCollapsed(false)
              }
            }}
          />
        </header>

        <main className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 bg-background">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
