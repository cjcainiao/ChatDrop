import { storage } from "@/utils/storage.ts"
import * as React from "react"
import { useState, useEffect } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  Users,
  PanelLeftClose,
  ChevronDown,
  Shield,
} from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip.tsx"

export interface NavSubItem {
  title: string
  to: string
  end?: boolean
  icon?: React.ComponentType<{ className?: string }>
}

export interface NavGroupItem {
  title: string
  icon: React.ComponentType<{ className?: string }>
  to?: string
  end?: boolean
  children?: NavSubItem[]
}

interface BackendSidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
}

const navConfig: NavGroupItem[] = [
  {
    title: "概览",
    to: "/backend",
    icon: LayoutDashboard,
    end: true,
  },
  {
    title: "用户管理",
    icon: Users,
    children: [
      { title: "用户列表", to: "/backend/users", end: true, icon: Users },
      { title: "权限角色", to: "/backend/users/roles", end: true, icon: Shield },
    ],
  },
]

function checkMatchPath(currentPath: string, targetPath: string, end?: boolean) {
  if (end) {
    return currentPath === targetPath
  }
  return currentPath === targetPath || currentPath.startsWith(targetPath + "/")
}

const SIDEBAR_OPEN_GROUP_KEY = "backend_sidebar_open_group"

export default function BackendSidebar({
  collapsed,
  onToggleCollapse,
}: BackendSidebarProps) {
  const location = useLocation()

  // 手风琴模式：计算当前激活的分组
  const activeGroup = React.useMemo(() => {
    const found = navConfig.find((item) =>
      item.children?.some((sub) => checkMatchPath(location.pathname, sub.to, sub.end))
    )
    return found ? found.title : null
  }, [location.pathname])

  // 初始化时优先读取持久化记录，若无则使用当前路由匹配项
  const [expandedGroup, setExpandedGroup] = useState<string | null>(() => {
    const cached = storage.local.get<string>(SIDEBAR_OPEN_GROUP_KEY)
    if (cached !== null) {
      return cached
    }
    return activeGroup
  })
  const [lastActiveGroup, setLastActiveGroup] = useState<string | null>(activeGroup)

  let currentOpenGroup = expandedGroup
  if (lastActiveGroup !== activeGroup) {
    setLastActiveGroup(activeGroup)
    if (activeGroup !== null) {
      setExpandedGroup(activeGroup)
      currentOpenGroup = activeGroup
    }
  }

  // 同步持久化存储当前展开的手风琴分组
  useEffect(() => {
    if (currentOpenGroup) {
      storage.local.set(SIDEBAR_OPEN_GROUP_KEY, currentOpenGroup)
    } else {
      storage.local.remove(SIDEBAR_OPEN_GROUP_KEY)
    }
  }, [currentOpenGroup])

  const toggleGroup = (title: string) => {
    setExpandedGroup((prev) => {
      const next = prev === title ? null : title
      if (next) {
        storage.local.set(SIDEBAR_OPEN_GROUP_KEY, next)
      } else {
        storage.local.remove(SIDEBAR_OPEN_GROUP_KEY)
      }
      return next
    })
  }

  if (collapsed) return null

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex h-full flex-col select-none">
        <div className="h-11 border-b border-border flex items-center justify-between px-4 shrink-0">
          <Link
            to="/backend"
            className="flex items-center overflow-hidden whitespace-nowrap"
          >
            <span className="font-semibold text-sm tracking-tight text-foreground">
              ChatDrop
            </span>
          </Link>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                aria-label="收起侧边栏"
              >
                <PanelLeftClose className="h-4 w-4 stroke-[1.75]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">收起侧边栏</TooltipContent>
          </Tooltip>
        </div>

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto overflow-x-hidden">
          {navConfig.map((item) => {
            const Icon = item.icon
            const hasChildren = Boolean(
              item.children && item.children.length > 0
            )
            const isOpen = currentOpenGroup === item.title

            if (!hasChildren && item.to) {
              return (
                <NavLink
                  key={item.title}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    "flex items-center gap-2.5 rounded-[6px] h-8 px-2.5 text-[13px] font-medium transition-colors " +
                    (isActive
                      ? "bg-muted text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50")
                  }
                >
                  <Icon className="h-4 w-4 stroke-[1.75]" />
                  <span className="truncate whitespace-nowrap">{item.title}</span>
                </NavLink>
              )
            }

            const isChildActive = item.children?.some((sub) =>
              checkMatchPath(location.pathname, sub.to, sub.end)
            )

            return (
              <div key={item.title} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(item.title)}
                  className={
                    "w-full flex items-center justify-between gap-2 rounded-[6px] h-8 px-2.5 text-[13px] font-medium transition-colors cursor-pointer " +
                    (isChildActive
                      ? "text-foreground font-medium bg-muted/40"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50")
                  }
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                    <span className="truncate whitespace-nowrap">{item.title}</span>
                  </div>
                  <ChevronDown
                    className={
                      "h-3.5 w-3.5 shrink-0 stroke-[2] transition-transform duration-200 text-muted-foreground " +
                      (isOpen ? "rotate-180 text-foreground" : "")
                    }
                  />
                </button>

                <div
                  className={
                    "grid transition-all duration-200 ease-in-out " +
                    (isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0 pointer-events-none")
                  }
                >
                  <div className="overflow-hidden pl-6 pr-1 space-y-0.5">
                    {item.children?.map((sub) => {
                      const SubIcon = sub.icon
                      return (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          end={sub.end}
                          className={({ isActive }) =>
                            "flex items-center gap-2 rounded-[6px] h-7 px-2 text-[12.5px] transition-colors " +
                            (isActive
                              ? "bg-muted text-foreground font-semibold"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/40")
                          }
                        >
                          {SubIcon && (
                            <SubIcon className="h-3.5 w-3.5 stroke-[1.75]" />
                          )}
                          <span className="truncate whitespace-nowrap">
                            {sub.title}
                          </span>
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              </div>
            )
          })}
        </nav>
      </div>
    </TooltipProvider>
  )
}
