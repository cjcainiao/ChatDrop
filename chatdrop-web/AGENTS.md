# ChatDrop Web 模块开发与协作规范

本文档为开发代理与协作团队提供前端工程标准架构说明。

## 1. 业务模块规范 (`src/views/`)
每个业务模块（如 `backend`、`home` 等）必须严格按照如下目录结构组织：
- `components/`：仅供该业务域复用的私有组件。
- `pages/`：只承载具体路由页面的视图组件，不混入通用布局与复杂底层抽象。
- `utils/`：该业务域专用的工具函数与数据处理器。
- `layout.tsx`：业务模块的骨架布局容器（只负责区域划分、外层视口自适应与 `<Outlet />` 插槽挂载，避免包含业务逻辑）。

## 2. 路由分治规范 (`src/router/`)
- 每个业务模块拥有独立的路由定义文件（如 `router/backend.tsx`、`router/home.tsx`），导出对应的 `RouteObject`。
- `router/index.tsx` 作为总装入口，只负责组合各个模块路由，避免所有子路由堆砌在一个文件中。

## 3. 组件规范与路径导入
- 底层通用 UI 控件统一归集到 `src/components/ui/`，通过 `cn` 工具函数配合 `cva` 或 Tailwind 类名实现样式扩展。
- 模块间导入一律采用 `@/*` 路径别名（例如 `import { Tooltip } from "@/components/ui/tooltip.tsx"`）。
- 严禁使用多层相对路径 `../../../` 进行跨层级寻址。

## 4. React 19 渲染与状态设计
- 严禁滥用 `useEffect` 处理纯由路由（`location`）或 props 派生的状态，避免在 effect 中同步调用 `setState` 触发 React 19 级联渲染警告。
- 路由切换联动（如移动端抽屉收起、历史标签追加）优先在组件渲染周期内直接派生处理。

## 5. 主题与样式规范
- 页面与组件样式统一使用语义化颜色变量：
  - 背景：`bg-background`（主背景）、`bg-card`（容器与面板卡片背景）、`bg-muted`（弱化底色与激活底色）。
  - 文字：`text-foreground`（主文字）、`text-muted-foreground`（次级文字）。
  - 边框：`border-border`。
- 禁止写死硬编码十六进制颜色，确保亮暗色模式自然适配。
