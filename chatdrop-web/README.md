# ChatDrop Web

ChatDrop Web 端前端项目，基于 Vite、React 19、TypeScript 和 Tailwind CSS 构建。

## 目录结构规范

```text
chatdrop-web/
├── public/                 # 静态资源（直接拷贝至打包根目录）
├── src/
│   ├── api/                # 全局后端接口定义
│   ├── components/
│   │   ├── ui/             # 底层原子 UI 组件（基于 Radix UI / shadcn）
│   │   └── common/         # 跨业务模块的全局通用组件
│   ├── lib/                # 基础类库封装与工具（如 cn）
│   ├── router/             # 路由配置层
│   │   ├── backend.tsx     # 后台管理路由配置
│   │   ├── home.tsx        # 前台首页路由配置
│   │   └── index.tsx       # 全局路由总装入口
│   ├── utils/              # 全局通用业务辅助函数（如 request 封装）
│   ├── views/              # 业务视图层（按业务模块划分）
│   │   ├── backend/        # 后台管理模块
│   │   │   ├── components/ # 后台私有业务组件（如 sidebar、navbar）
│   │   │   ├── pages/      # 后台私有页面组件（如 index）
│   │   │   ├── utils/      # 后台私有辅助工具
│   │   │   └── layout.tsx  # 后台骨架布局
│   │   └── home/           # 前台主页模块
│   │       ├── components/ # 首页私有业务组件
│   │       ├── pages/      # 首页私有页面组件
│   │       ├── utils/      # 首页私有辅助工具
│   │       └── layout.tsx  # 首页骨架布局
│   ├── App.tsx             # 应用顶层根组件
│   ├── index.css           # 全局 CSS 变量、重置与 Tailwind 入口
│   └── main.tsx            # 应用挂载入口
├── .oxlintrc.json          # Oxlint 语法校验规则
├── components.json         # 组件库配置
├── package.json
└── vite.config.ts          # Vite 配置文件
```

## 开发与构建命令

```bash
# 启动本地开发服务
npm run dev

# 执行代码风格与语法规范检查
npm run lint

# TypeScript 类型检查并执行打包构建
npm run build

# 本地预览生产构建产物
npm run preview
```

## 代码开发守则

1. **路径别名规范**：源码内部统一使用 `@/*` 别名导入，避免使用多层深度的相对路径 `../../../`。
2. **样式变量规范**：颜色遵循 Tailwind CSS v4 与 CSS 变量体系，统一使用 `bg-background`、`text-foreground`、`bg-card`、`bg-muted`、`border-border` 等语义化变量，避免在各组件中硬编码十六进制颜色值。
3. **状态派生规范**：避免在 `useEffect` 中同步执行 `setState` 触发级联重渲染，优先在组件渲染期间直接计算派生状态。
4. **编码规范**：所有代码文件统一采用 UTF-8 无 BOM 格式保存。
