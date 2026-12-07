import { storage } from "@/utils/storage.ts"
import { useState, useRef, useEffect } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  PanelLeftOpen,
  X,
  UserRound,
  Palette,
  Sun,
  Moon,
  Contrast,
  Check,
  ChevronLeft,
} from "lucide-react"
import { Popover as PopoverPrimitive } from "radix-ui"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip.tsx"

export interface HistoryEntry {
  key: string
  path: string
  title: string
}

interface BackendNavbarProps {
  collapsed?: boolean
  mobileOpen?: boolean
  onExpandSidebar?: () => void
}

const routeTitleMap: Record<string, string> = {
  "/backend": "概览",
  "/backend/users": "用户管理",
  "/backend/users/roles": "权限角色",
}

type ThemeMode = "light" | "dark" | "system"

const NAVBAR_HISTORY_KEY = "backend_navbar_history"

export default function BackendNavbar({
  collapsed,
  onExpandSidebar,
}: BackendNavbarProps) {
  const location = useLocation()
  const navigate = useNavigate()

  // 读取持久化的历史标签记录
  const [entries, setEntries] = useState<HistoryEntry[]>(() => {
    const cached = storage.local.get<HistoryEntry[]>(NAVBAR_HISTORY_KEY)
    if (cached && Array.isArray(cached) && cached.length > 0) {
      return cached
    }
    return [{ key: "/backend", path: "/backend", title: "概览" }]
  })
  const [prevPath, setPrevPath] = useState(location.pathname)

  // 渲染期间直接检查并追加历史标签，同时同步持久化
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname)
    const currentPath = location.pathname
    const title = routeTitleMap[currentPath] || "页面"
    if (!entries.some((e) => e.path === currentPath)) {
      const nextEntries = [...entries, { key: currentPath, path: currentPath, title }]
      setEntries(nextEntries)
      storage.local.set(NAVBAR_HISTORY_KEY, nextEntries)
    }
  }

  const pagesRef = useRef<HTMLElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const dragInfo = useRef({
    pointerId: null as number | null,
    startX: 0,
    startScrollLeft: 0,
    suppressClick: false,
    dragged: false,
  })

  const [profileOpen, setProfileOpen] = useState(false)
  const [themeSubOpen, setThemeSubOpen] = useState(false)
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    return storage.local.get<ThemeMode>("theme_mode", "system") || "system"
  })

  // 滚动聚焦已访问标签
  useEffect(() => {
    const pages = pagesRef.current
    if (!pages) return
    const activeTab = pages.querySelector<HTMLElement>('[data-active="true"]')
    if (!activeTab) return

    const pagesRect = pages.getBoundingClientRect()
    const tabRect = activeTab.getBoundingClientRect()
    if (tabRect.left < pagesRect.left) {
      pages.scrollLeft += tabRect.left - pagesRect.left
    } else if (tabRect.right + 8 > pagesRect.right) {
      pages.scrollLeft += tabRect.right + 8 - pagesRect.right
    }
  }, [location.pathname, entries])

  const closeEntry = (path: string, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()

    const index = entries.findIndex((entry) => entry.path === path)
    if (index < 0) return

    const isCurrent = location.pathname === path
    const updated = entries.filter((entry) => entry.path !== path)
    setEntries(updated)
    storage.local.set(NAVBAR_HISTORY_KEY, updated)

    if (!isCurrent) return

    const next = updated[index] ?? updated[index - 1]
    if (next) {
      navigate(next.path)
    } else {
      const defaultEntry = { key: "/backend", path: "/backend", title: "概览" }
      const resetEntries = [defaultEntry]
      setEntries(resetEntries)
      storage.local.set(NAVBAR_HISTORY_KEY, resetEntries)
      navigate(defaultEntry.path)
    }
  }

  const startHistoryDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return
    if (event.target instanceof Element && event.target.closest("button")) {
      return
    }

    const pages = pagesRef.current
    if (!pages || pages.scrollWidth <= pages.clientWidth) return

    dragInfo.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: pages.scrollLeft,
      suppressClick: false,
      dragged: false,
    }
  }

  const moveHistoryDrag = (event: React.PointerEvent<HTMLElement>) => {
    const pages = pagesRef.current
    if (!pages || event.pointerId !== dragInfo.current.pointerId) return

    const distance = event.clientX - dragInfo.current.startX
    if (!dragInfo.current.dragged && Math.abs(distance) < 5) return

    if (!dragInfo.current.dragged) {
      dragInfo.current.dragged = true
      setIsDragging(true)
      pages.setPointerCapture(event.pointerId)
    }

    event.preventDefault()
    pages.scrollLeft = dragInfo.current.startScrollLeft - distance
  }

  const stopHistoryDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerId !== dragInfo.current.pointerId) return

    const pages = pagesRef.current
    if (dragInfo.current.dragged) {
      dragInfo.current.suppressClick = true
      if (pages?.hasPointerCapture(event.pointerId)) {
        pages.releasePointerCapture(event.pointerId)
      }
      window.setTimeout(() => {
        dragInfo.current.suppressClick = false
      }, 0)
    }

    dragInfo.current.pointerId = null
    dragInfo.current.dragged = false
    setIsDragging(false)
  }

  const preventDragClick = (event: React.MouseEvent) => {
    if (dragInfo.current.suppressClick) {
      event.preventDefault()
      event.stopPropagation()
      dragInfo.current.suppressClick = false
    }
  }

  const chooseTheme = (mode: ThemeMode) => {
    setThemeMode(mode)
    storage.local.set("theme_mode", mode)
    if (mode === "dark") {
      document.documentElement.classList.add("dark")
    } else if (mode === "light") {
      document.documentElement.classList.remove("dark")
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
      document.documentElement.classList.toggle("dark", prefersDark)
    }
    setThemeSubOpen(false)
    setProfileOpen(false)
  }

  const themeOptions = [
    { mode: "light" as const, label: "亮色", icon: Sun },
    { mode: "dark" as const, label: "暗色", icon: Moon },
    { mode: "system" as const, label: "跟随系统", icon: Contrast },
  ]

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex h-11 w-full items-center gap-1 sm:gap-2 min-w-0 pr-3 sm:pr-5 select-none bg-card">
        {/* 展开按钮 */}
        <div className={collapsed ? "flex items-center shrink-0 ml-1" : "flex md:hidden items-center shrink-0 ml-1"}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onExpandSidebar}
                className="flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-md hover:bg-muted/60"
                aria-label="展开侧边栏"
              >
                <PanelLeftOpen className="h-[17px] w-[17px] stroke-[1.7]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">展开侧边栏</TooltipContent>
          </Tooltip>
        </div>

        {/* 顶部标签栏 */}
        <nav
          ref={pagesRef}
          className={`flex flex-1 items-center gap-0 min-w-0 h-full overflow-x-auto overflow-y-hidden pr-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          aria-label="已访问的后台页面"
          onPointerDown={startHistoryDrag}
          onPointerMove={moveHistoryDrag}
          onPointerUp={stopHistoryDrag}
          onPointerCancel={stopHistoryDrag}
          onClickCapture={preventDragClick}
        >
          {entries.map((entry) => {
            const isActive = location.pathname === entry.path
            return (
              <div
                key={entry.key}
                data-active={isActive}
                className={`group relative flex h-full shrink-0 items-center transition-colors ${
                  isActive
                    ? "bg-muted/70 text-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                }`}
              >
                <Link
                  to={entry.path}
                  draggable={false}
                  className="inline-flex h-full items-center justify-center px-3.5 sm:px-6 text-[13px] sm:text-sm whitespace-nowrap no-underline text-inherit"
                >
                  <span className="leading-none">{entry.title}</span>
                </Link>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => closeEntry(entry.path, e)}
                      aria-label={`关闭${entry.title}标签`}
                      className="absolute z-10 top-0.5 right-[-6px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-muted-foreground/70 text-background ring-2 ring-card hover:bg-destructive hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer pointer-events-none group-hover:pointer-events-auto"
                    >
                      <X className="h-2 w-2 stroke-[2.4]" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">关闭{entry.title}</TooltipContent>
                </Tooltip>
              </div>
            )
          })}
        </nav>

        {/* 右侧用户菜单 */}
        <div className="flex items-center shrink-0">
          <PopoverPrimitive.Root open={profileOpen} onOpenChange={setProfileOpen}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverPrimitive.Trigger asChild>
                  <button
                    type="button"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="打开用户菜单"
                  >
                    <UserRound className="h-4 w-4 stroke-[1.8]" />
                  </button>
                </PopoverPrimitive.Trigger>
              </TooltipTrigger>
              <TooltipContent side="bottom">个人中心</TooltipContent>
            </Tooltip>

            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Content
                align="end"
                sideOffset={8}
                className="z-50 w-40 rounded-xl border border-border bg-card p-1 text-card-foreground shadow-lg backdrop-blur-md transition-all outline-none animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
              >
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-semibold bg-muted text-foreground transition-colors cursor-pointer text-left hover:bg-muted/80"
                >
                  <UserRound className="h-4 w-4 stroke-[1.8]" />
                  <span>个人中心</span>
                </button>

                <div className="my-1.5 h-px bg-border" role="separator" />

                <PopoverPrimitive.Root
                  open={themeSubOpen}
                  onOpenChange={setThemeSubOpen}
                >
                  <PopoverPrimitive.Trigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer text-left"
                    >
                      <Palette className="h-4 w-4 stroke-[1.8]" />
                      <span className="flex-1">主题</span>
                      <ChevronLeft className="h-3.5 w-3.5 stroke-[1.8] text-muted-foreground" />
                    </button>
                  </PopoverPrimitive.Trigger>

                  <PopoverPrimitive.Portal>
                    <PopoverPrimitive.Content
                      side="left"
                      align="start"
                      sideOffset={4}
                      className="z-50 w-32 rounded-xl border border-border bg-card p-1 text-card-foreground shadow-lg backdrop-blur-md outline-none animate-in fade-in-0 zoom-in-95"
                    >
                      <div className="flex flex-col gap-0.5">
                        {themeOptions.map((option) => {
                          const Icon = option.icon
                          const isSelected = themeMode === option.mode
                          return (
                            <button
                              key={option.mode}
                              type="button"
                              onClick={() => chooseTheme(option.mode)}
                              className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-muted text-foreground font-semibold"
                                  : "text-foreground hover:bg-muted/60"
                              }`}
                            >
                              <Icon className="h-4 w-4 stroke-[1.8]" />
                              <span className="flex-1 text-left">
                                {option.label}
                              </span>
                              {isSelected && (
                                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </PopoverPrimitive.Content>
                  </PopoverPrimitive.Portal>
                </PopoverPrimitive.Root>
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>
        </div>
      </div>
    </TooltipProvider>
  )
}
