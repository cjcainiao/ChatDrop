import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Table,
  Button,
  Input,
  Select,
  Form,
  Badge,
  Switch,
  Space,
  Avatar,
  Typography,
} from "@arco-design/web-react"
import type { ColumnProps } from "@arco-design/web-react/es/Table"
import { UserPlus, Search, RotateCw, Copy, Check } from "lucide-react"
import { getBackendUsers, type BackendUserItem } from "@/api/backend/users.ts"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip.tsx"

const FormItem = Form.Item
const Option = Select.Option
const { Text } = Typography

type EnabledFilter = "all" | "yes" | "no"

export default function BackendUserListPage() {
  const [form] = Form.useForm()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [searchParams, setSearchParams] = useState<{
    keyword?: string
    enabled: EnabledFilter
  }>({
    keyword: "",
    enabled: "all",
  })

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      "backend-users",
      page,
      pageSize,
      searchParams.keyword,
      searchParams.enabled,
    ],
    queryFn: () =>
      getBackendUsers({
        page,
        pageSize,
        keyword: searchParams.keyword || undefined,
        status:
          searchParams.enabled === "all"
            ? undefined
            : searchParams.enabled === "yes"
            ? 0
            : 1,
      }),
  })

  const total = data?.total ?? 0
  const items = data?.list ?? []

  const handleSearch = (values: { keyword?: string; enabled?: EnabledFilter }) => {
    setPage(1)
    setSearchParams({
      keyword: values.keyword?.trim() || "",
      enabled: values.enabled || "all",
    })
  }

  const handleReset = () => {
    form.resetFields()
    setPage(1)
    setSearchParams({
      keyword: "",
      enabled: "all",
    })
  }

  const handleCopyEmail = (id: number, email: string) => {
    navigator.clipboard.writeText(email)
    setCopiedId(id)
    setTimeout(() => {
      setCopiedId(null)
    }, 1500)
  }

  const formatDate = (value: string | null) => {
    if (!value) return "从未登录"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const columns: ColumnProps<BackendUserItem>[] = [
    {
      title: "ID",
      dataIndex: "id",
      width: 70,
      align: "center",
      render: (id) => <span className="font-mono text-xs text-muted-foreground">{id}</span>,
    },
    {
      title: "用户",
      dataIndex: "username",
      width: 220,
      render: (_, record) => {
        const char = (record.nickname?.trim() || record.username.trim()).charAt(0).toUpperCase()
        return (
          <Space size={10} className="py-0.5">
            <Avatar size={32} className="!bg-muted !text-foreground font-semibold !text-xs !border !border-border/70">
              {char || "?"}
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-foreground text-xs leading-snug truncate">
                {record.username}
              </span>
              <span className="text-[11px] text-muted-foreground leading-tight truncate">
                {record.nickname || "未设置昵称"}
              </span>
            </div>
          </Space>
        )
      },
    },
    {
      title: "昵称",
      dataIndex: "nickname",
      width: 140,
      render: (val) => val || <Text type="secondary">—</Text>,
    },
    {
      title: "邮箱",
      dataIndex: "email",
      width: 230,
      render: (val, record) =>
        val ? (
          <div className="inline-flex items-center gap-1.5 group/email">
            <span className="font-mono text-xs text-foreground/80">{val}</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => handleCopyEmail(record.id, val)}
                  className="opacity-0 group-hover/email:opacity-100 p-0.5 rounded text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                  aria-label="复制邮箱"
                >
                  {copiedId === record.id ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                {copiedId === record.id ? "已复制!" : "复制邮箱"}
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: "启用状态",
      dataIndex: "status",
      width: 120,
      render: (status) => {
        const isEnabled = status === 0
        return (
          <Badge
            status={isEnabled ? "success" : "error"}
            text={isEnabled ? "已启用" : "已禁用"}
          />
        )
      },
    },
    {
      title: "快速切换",
      dataIndex: "status",
      width: 100,
      render: (status) => {
        const isEnabled = status === 0
        return <Switch checked={isEnabled} size="small" />
      },
    },
    {
      title: "最近登录",
      dataIndex: "lastLoginAt",
      width: 160,
      render: (val) => (
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {formatDate(val)}
        </span>
      ),
    },
    {
      title: "创建时间",
      dataIndex: "createdAt",
      width: 160,
      render: (val) => (
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {formatDate(val)}
        </span>
      ),
    },
    {
      title: "操作",
      width: 130,
      fixed: "right",
      align: "center",
      render: () => (
        <Space size={10}>
          <button
            type="button"
            className="text-xs text-foreground font-medium hover:underline underline-offset-4 cursor-pointer transition-colors"
          >
            编辑
          </button>
          <button
            type="button"
            className="text-xs text-destructive font-medium hover:underline underline-offset-4 cursor-pointer transition-colors"
          >
            删除
          </button>
        </Space>
      ),
    },
  ]

  return (
    <TooltipProvider delayDuration={150}>
      <section className="max-w-[1320px] mx-auto space-y-4 select-none" aria-label="用户管理">
        {/* 头部标题与新建按钮 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="m-0 text-foreground text-xl font-bold tracking-tight">用户管理</h2>
            <p className="m-0 mt-1 text-muted-foreground text-xs">管理站点的用户账号、基本信息与状态</p>
          </div>
          <Button
            type="primary"
            icon={<UserPlus className="h-4 w-4 inline-block" />}
            className="self-start sm:self-auto !rounded-md"
          >
            新建用户
          </Button>
        </div>

        {/* 搜索与筛选卡片 */}
        <div className="p-4 rounded-xl border border-border/80 bg-card shadow-2xs">
          <Form
            form={form}
            layout="inline"
            initialValues={{ enabled: "all" }}
            onValuesChange={(_, vs) => {
              if (vs.enabled !== searchParams.enabled) {
                setPage(1)
                setSearchParams((prev) => ({ ...prev, enabled: vs.enabled || "all" }))
              }
            }}
            onSubmit={handleSearch}
            className="flex flex-wrap items-center gap-y-3"
          >
            <FormItem label="关键词" field="keyword" className="!mb-0 !mr-4 min-w-[240px]">
              <Input
                placeholder="搜索用户名或邮箱"
                allowClear
                prefix={<Search className="h-3.5 w-3.5 text-muted-foreground" />}
                className="!rounded-md"
              />
            </FormItem>

            <FormItem label="启用状态" field="enabled" className="!mb-0 !mr-4 w-[160px]">
              <Select placeholder="选择状态" className="!rounded-md">
                <Option value="all">全部状态</Option>
                <Option value="yes">已启用</Option>
                <Option value="no">已禁用</Option>
              </Select>
            </FormItem>

            <FormItem className="!mb-0">
              <div className="inline-flex items-center gap-2">
                <Button type="primary" htmlType="submit" className="!rounded-md">
                  查询
                </Button>
                <Button onClick={handleReset} className="!rounded-md">
                  重置
                </Button>
                <Button
                  icon={<RotateCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />}
                  onClick={() => refetch()}
                  className="!rounded-md"
                >
                  刷新
                </Button>
              </div>
            </FormItem>
          </Form>
        </div>

        {/* 结果统计标题 */}
        <div className="flex justify-between items-center text-sm font-semibold text-foreground px-0.5">
          <span>用户列表</span>
          <span className="text-xs font-normal text-muted-foreground tabular-nums">共 {total} 个用户</span>
        </div>

        {/* 表格容器 */}
        <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs">
          <Table
            rowKey="id"
            loading={isLoading}
            columns={columns}
            data={items}
            scroll={{ x: 1200 }}
            border={{ wrapper: true, cell: true }}
            stripe
            className="user-management-table"
            pagination={{
              current: page,
              pageSize,
              total,
              sizeCanChange: true,
              showTotal: true,
              sizeOptions: [10, 20, 50],
              onChange: (current, size) => {
                setPage(current)
                setPageSize(size)
              },
            }}
          />
        </div>
      </section>
    </TooltipProvider>
  )
}
