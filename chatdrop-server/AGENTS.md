# ChatDrop 后端开发规范

ChatDrop 是聊天式文件传输服务，本项目只有后端，没有前端应用；本文件约束整个项目。新增或修改代码时，先遵循现有目录、分层和配置方式，不引入与当前技术栈冲突的框架或运行方式。

## 项目结构

- 运行目标为 Node 24（见 `.nvmrc`），`package.json` 要求 Node `>=22.18`。
- 使用 Express 5、TypeScript、Zod、Knex 和 `jose`。
- `.ts` 由 Node 原生类型擦除直接执行，不使用构建产物，不生成 `dist`。
- 数据库统一通过 Knex 访问，支持 SQLite、MySQL、PostgreSQL，默认使用 SQLite。

```text
express/
├─ src/
│  ├─ main.ts                 应用装配、数据库连接、启动与优雅关闭
│  ├─ api/
│  │  ├─ index.ts             路由汇总与统一挂载
│  │  ├─ config.ts            版本等配置相关接口
│  │  ├─ auth.ts              注册、登录认证接口
│  │  └─ users.ts             用户接口
│  ├─ config/                 空目录，不作为运行时配置来源
│  ├─ core/
│  │  ├─ config.ts            读取、校验并缓存 config.json 与环境变量
│  │  ├─ logger.ts            控制台日志、文件日志与轮转
│  │  ├─ exceptions.ts        异常体系、404 与全局错误出口
│  │  └─ result.ts            统一响应结构
│  ├─ db/
│  │  ├─ client.ts            Knex 客户端、连接验证与连接池关闭
│  │  ├─ sqlite/create_tables.sql
│  │  ├─ mysql/create_tables.sql
│  │  └─ postgres/create_tables.sql
│  ├─ enums/
│  │  ├─ response-code.ts     统一响应码
│  │  └─ user-status.ts       用户状态常量
│  ├─ middleware/
│  │  ├─ index.ts             全局中间件与路由兜底装配
│  │  ├─ cors.ts              CORS
│  │  ├─ debug.ts             调试请求日志与敏感字段打码
│  │  └─ validate.ts          Zod 请求体校验
│  ├─ repositories/           数据库访问层
│  ├─ schemas/                Zod 请求规则与请求/响应类型
│  ├─ services/               业务逻辑层
│  └─ utils/
│     ├─ ip.ts                客户端 IP 规范化
│     ├─ jwt.ts               JWT 签发与验证
│     ├─ password.ts          密码加盐哈希与校验
│     └─ response-header.ts   通用响应头写入
├─ data/                      SQLite 运行时数据目录，数据库文件不提交
├─ logs/                      运行时日志目录，不提交
├─ config.json                非敏感配置的唯一来源
├─ .env.example               敏感环境变量示例
├─ .env                       本地敏感环境变量，不提交
├─ tsconfig.json
├─ package.json、package-lock.json
├─ eslint.config.js
├─ Makefile
└─ AGENTS.md
```

- `src/config/` 只是预留空目录；运行时配置统一由 `src/core/config.ts` 读取，不在此目录另建配置入口。
- `src/core/` 只放跨模块通用能力，不出现用户、角色、权限等业务概念。
- `src/utils/` 放无业务归属的纯函数或通用技术工具，不直接读取配置和环境变量。
- `src/enums/` 放响应码、用户状态等全局固定的常量集合，统一使用 `as const` 对象和推导类型。
- `src/middleware/` 放全局中间件及装配逻辑；中间件执行顺序只在 `src/middleware/index.ts` 维护，`main.ts` 不逐个注册。
- 空文件保持为空，不写 TODO、占位代码或操作提醒。

### 分层职责

固定调用方向为 `API -> Service -> Repository`：

- `src/api/` 只处理 HTTP：声明路由、应用参数校验、调用 Service、输出成功响应；不得写 SQL，不得直接使用 `db`，不得承载核心业务规则。
- `src/services/` 处理业务规则、状态检查、权限判断、数据组装与错误抛出；不得直接使用 `db`，只通过 Repository 读写数据。
- `src/repositories/` 只负责数据库查询与持久化，使用 `src/db/client.ts` 导出的 `db`；不得依赖 `Request`、`Response` 或 HTTP 状态码。
- 涉及多表写入或需要保证一致性的操作必须使用事务；由于数据库禁用外键，关联数据一致性必须在应用层维护。
- 新业务先补齐对应 Service 与 Repository，再将 API 中的未实现异常替换为真实调用，不在路由处理器中堆叠业务代码。

## 接口与参数校验

- 成功响应统一为 `{ code: 200, msg, data }`，只通过 `res.json(success(data))` 输出；无内容时 `data` 为 `null`，字段不得省略。
- 失败响应由全局错误出口生成，结构同为 `{ code, msg, data }`，其中 `code` 是对应的数字错误码，如 `400`、`404`。
- 响应体中的 `code` 必须引用 `src/enums/response-code.ts` 的 `RESPONSE_CODE`，禁止在业务代码中直接写数字响应码。
- `GET /health` 固定挂载在根路径，不受 `server.apiPrefix` 影响。
- 业务路由统一挂到 `src/api/index.ts` 的 `apiRouter`；`server.apiPrefix` 为空时落在根路径，非空时所有业务接口统一加该前缀。
- 每个 API 模块导出 `Router`，并在 `src/api/index.ts` 汇总；当前业务接口包含注册、登录，`GET /version` 位于配置路由。
- 所有路由处理函数都使用 `async`；即使暂时没有异步操作，也保持统一签名。
- 请求体规则统一使用 Zod，定义在 `src/schemas/<模块>.ts`；请求类型与响应类型也放在 schema 文件，API 文件只导入和使用。注册请求必须包含 `confirmPassword`，由 Schema 校验两次密码一致；该字段不写数据库、不写日志、不返回客户端。
- 请求体校验统一使用 `validateBody(schema, message)` 路由中间件。校验失败抛 `BadRequest`，问题详情通过 `data.issues` 返回；校验成功后将 `safeParse` 的转换结果写回 `req.body`。
- 路径参数、查询参数等非请求体输入也必须在进入 Service 前校验，失败直接抛 `BadRequest`。
- 优先用 Schema 表达 trim、长度、格式和类型转换，不在每个路由中重复手写字段检查。
- `POST /auth/register` 与 `POST /auth/login` 均已实现；注册成功返回 HTTP 201，登录成功返回 HTTP 200。登录凭据错误统一返回 401，禁用或锁定账号返回 403。
- 登录成功时将 JWT 写入 `Authorization: Bearer <token>` 响应头，统一通过 `src/utils/response-header.ts` 的 `writeResponseHeaders` 写入；响应体只保留 `tokenType`、`expiresIn` 和 `user`，不返回 `accessToken`。

## 配置与环境变量

- `config.json` 是可公开配置的唯一来源，`src/core/config.ts` 在首次导入时读取、校验并导出冻结配置；校验失败时进程直接退出。
- `.env` 通过启动脚本的 `--env-file-if-exists=.env` 加载，只保存数据库连接信息和 JWT 密钥等敏感值。
- 业务代码禁止直接读取 `process.env`；新增环境变量时只能在 `src/core/config.ts` 中读取和校验。
- 修改配置字段时，同步更新 `src/core/config.ts`、`config.json`、`.env.example` 和本文档。
- 必填字段包括 `app.name`、`app.version`、`server.port`、`server.bodyLimit`、`server.trustProxy` 和 `log.level`；`app.description` 默认为空字符串。
- `server.port` 必须是 1~65535 的整数。
- `server.apiPrefix` 为空表示不加前缀；非空时必须以 `/` 开头，并去掉末尾 `/`。
- `server.allowOrigins` 只接受非空字符串数组；`["*"]` 表示允许所有来源，空数组表示不主动放行跨域。
- `debug` 默认为 `false`，控制调试请求日志，以及 5xx 响应是否返回堆栈。
- `log.level`、`log.fileLevel` 只接受 `debug`、`info`、`warn`、`error`；`log.format` 只接受 `text`、`json`；`log.color` 只接受 `auto`、`true`、`false`。
- `log.file` 为空时不写文件；相对路径按项目根目录解析。`log.fileMaxSize` 支持字节数或 `"5MB"` 一类字符串，`0` 表示不限制；`log.maxFiles` 为非负整数，`0` 表示不保留历史文件。
- `database.driver` 只接受 `sqlite`、`mysql`、`postgres`，默认 `sqlite`；只校验当前选中数据库所需的环境变量。
- SQLite 使用 `SQLITE_DATABASE_FILE`；MySQL 使用 `MYSQL_DATABASE_URL`；PostgreSQL 使用 `POSTGRES_DATABASE_URL`。
- MySQL、PostgreSQL 的连接 URL 必须包含用户名、密码和数据库名，密码中的特殊字符必须进行 URL 编码。
- `database.pool` 配置 Knex 连接池：`min` 为 0~1000、`max` 为 1~1000、`acquireTimeoutMillis` 为 1~600000、`idleTimeoutMillis` 为 1~3600000，且 `min` 不得大于 `max`。
- 连接池参数在启动时读取，修改后必须重启服务；SQLite 建议使用较小连接数，MySQL/PostgreSQL 按并发量调整。

## 数据库与 SQL

- 所有数据库访问统一从 `src/db/client.ts` 导入 `db`，不得在 API、Service 或其它模块重复创建连接。
- 启动顺序固定为读取配置、验证数据库连接、监听 HTTP 端口；连接失败时不得对外提供服务。
- 收到 `SIGINT` 或 `SIGTERM` 时先停止接收请求，再关闭数据库连接池。
- SQLite 数据库文件示例为 `data/chatdrop.db`，由 `SQLITE_DATABASE_FILE` 指定；`data/*.db` 及 WAL 文件均不提交。
- 三种数据库的建表入口分别为 `src/db/sqlite/create_tables.sql`、`src/db/mysql/create_tables.sql`、`src/db/postgres/create_tables.sql`。
- 应用启动时不自动建表、不自动迁移；建表脚本必须通过显式命令执行。
- 数据结构变更必须同时维护三种数据库方言，保持字段名、类型语义、默认值、索引和更新时间行为一致。
- 数据库禁止外键约束、外键级联和 `REFERENCES`；关联记录是否存在、是否允许删除等一致性由应用层校验、索引和事务维护。
- 用户状态使用数字：`0` 禁用、`1` 正常、`2` 锁定。状态合法值由应用层保证，不在表上增加状态 `CHECK` 约束。
- 用户密码字段固定命名为 `password`，只保存密码哈希，严禁保存或记录明文密码。`src/utils/password.ts` 使用随机盐和 `scrypt`，业务代码不得自行实现其它弱哈希方案。
- 不增加用户名、邮箱长度或时间格式这类表级 `CHECK` 约束；输入长度和格式由 Zod/Schema 与业务层校验。
- SQL 单列主键直接写在字段定义上，并使用与现有脚本一致的字段对齐格式。
- SQL 关键字大写，一条字段或索引占一行；注释保持简短、直接，只说明字段或语句用途。
- MySQL 使用字段 `COMMENT` 表达字段含义；SQLite、PostgreSQL 使用字段行尾 `--` 注释。
- MySQL 的时间字段使用 `DATETIME(3)`，通过 `ON UPDATE CURRENT_TIMESTAMP(3)` 刷新 `updated_at`；PostgreSQL 使用 `TIMESTAMPTZ(3)` 和触发器；SQLite 使用 ISO UTC 文本和触发器。
- 邮箱唯一性需要兼容空值，并保持 SQLite/PostgreSQL 的大小写不敏感语义；新增唯一索引或普通索引时三种方言都要同步检查。

## JWT、认证与权限

- JWT 统一使用 `src/utils/jwt.ts`，业务代码不直接散用 `jose`。
- JWT 固定使用 `HS256`，签发时包含 `iat` 和 `exp`，默认有效期 15 分钟。
- 签名密钥只从 `src/core/config.ts` 导出的 `jwtConfig.secret` 获取；`JWT_SECRET` 至少 32 字节，不得写进代码、`config.json` 或日志。
- 签发 JWT 只放在登录等认证成功流程中；密码校验、账号状态检查和权限装配都属于 Service 业务规则。
- 认证失败使用 `Unauthorized`（401）；已认证但无权限使用 `Forbidden`（403），不得混用。
- 只有状态为 `1` 的账号才能访问受保护资源；禁用或锁定账号必须拒绝认证。
- 客户端请求体中的角色、权限或用户身份不能直接作为授权依据；授权必须基于服务端认证身份和当前数据库数据。
- 后续新增认证中间件时，只对受保护路由按需挂载；健康检查、注册、登录保持公开。
- 当前注册与登录流程均已完成：密码使用 Node `crypto.scrypt` 加盐哈希；登录按用户名不区分大小写查询，成功后签发 JWT 并更新 `last_login_at`。JWT 认证中间件和 RBAC 权限模型尚未实现。
- 后续实现 RBAC 时，用户、角色、权限及关联关系必须同时维护三种 SQL 方言；由于禁止外键，关联变更必须使用事务并做应用层校验。

## 异常、响应与日志

- 业务错误抛出 `AppError` 及其子类：`BadRequest`（400）、`Unauthorized`（401）、`Forbidden`（403）、`NotFound`（404）、`Conflict`（409）、`TooManyRequests`（429）、`Internal`（500）、`NotImplemented`（501）。
- 不写 `try/catch` 后自行 `res.json(error(...))`，也不手动调用 `next(err)`；Express 5 会把 async 处理器的拒绝交给全局错误出口。
- 全局 `errorHandler` 必须保留 4 个参数并注册在所有路由之后，由 `setupFallback` 装配；`res.headersSent` 为真时交回 `next(err)`。
- 4xx 可以返回安全的结构化详情；5xx 对外只返回“服务器内部错误”，细节只写日志。`debug` 为 `true` 时，5xx 才额外返回堆栈。
- 日志统一使用 `src/core/logger.ts` 的 `logger`，业务代码禁止使用 `console.log` 输出运行信息。
- 日志级别、格式、颜色、文件路径、大小上限和轮转数量全部来自 `log` 配置。
- 同一请求需要绑定固定字段时使用 `logger.child({ rid })`。
- 客户端 IP 统一使用 `src/utils/ip.ts` 的 `getClientIp` 和 `getClientIps`，不直接解析 `X-Forwarded-For`。

## 中间件

- `setupMiddleware` 固定装配：关闭 `x-powered-by`、按配置启用 `trust proxy`、CORS、`express.json`、`debugLog`。
- `setupFallback` 固定在业务路由之后装配：先 `notFoundHandler`，最后 `errorHandler`，顺序不能颠倒。
- `validateBody` 是路由级中间件，不放入全局中间件链。
- `debugLog` 仅在 `debug` 为 `true` 时记录请求方法、完整地址、查询参数、参数、请求体、IP，以及响应状态码和耗时。
- 请求日志中的 `password`、`confirmPassword`、`passwd`、`token`、`authorization`、`secret`、`cookie` 字段必须递归替换为 `***`，不得输出原始敏感值。
- CORS 只由 `server.allowOrigins` 控制；允许跨域时通过 `Access-Control-Expose-Headers` 暴露 `Authorization`，预检请求直接返回 204，不进入业务路由。

## 注释与代码风格

- TypeScript 文件顶部使用一行中文短语说明用途；关键注释放在代码上方，保持一行，只解释当前代码。
- 不写设计动机长段落、第三人称介绍，也不复述签名或显而易见的语句。
- 只使用可擦除语法：禁止 `enum`、`namespace`、装饰器、构造函数参数属性；常量集合使用 `as const` 对象。
- 相对导入必须带 `.ts` 后缀；类型导入必须使用 `import type`，项目已开启 `verbatimModuleSyntax`。
- 使用 2 空格缩进、行尾不加分号、字符串使用双引号；文件名使用 kebab-case，业务模块使用 `<业务>.ts`。
- 优先函数式导出和纯函数，少用 class；异常类等确有必要的类型除外。
- 不修改与当前任务无关的文件，不顺手重构未涉及模块。

## 常用命令与验证

- PowerShell 中禁止运行 `npm.ps1`，所有 npm 命令统一写成 `cmd /c npm ...`。
- 安装依赖：`cmd /c npm install`。
- 类型检查：`cmd /c npm run typecheck`。
- 开发启动：`cmd /c npm run dev`；当前脚本与 `start` 相同，未启用 `--watch`。
- `Makefile` 提供 `install`、`dev`、`start`、`typecheck`、`test`、`check`、`clean`、`help`；本机没有 `make` 时直接执行对应 npm 命令。
- 修改代码后至少运行 `cmd /c npm run typecheck`。
- 修改路由、校验或中间件后，必须启动服务并用 `curl` 验证状态码与响应体，验证完成后停止进程。
- `cmd /c npm test` 当前没有测试文件；新增测试时同步维护 `package.json` 的 `test` 脚本。
- 项目没有构建步骤，不创建 `dist`，也不把 `.ts` 预编译作为运行前提。
- `eslint.config.js` 已存在，但 ESLint 相关开发依赖尚未安装，当前没有可执行的 lint 脚本。

## 当前现状

- `server.apiPrefix` 为空，现有接口都在根路径。
- 现有接口：`GET /health`、`GET /version`、`POST /auth/register`、`POST /auth/login`。
- 注册已完成 Zod 校验（包含两次密码一致性）、用户名/邮箱重复检查、scrypt 密码哈希和用户创建，成功返回 201。
- 登录已完成 Zod 校验、大小写不敏感的用户名查询、scrypt 密码校验、账号状态检查和 JWT 签发；Token 通过 `Authorization: Bearer <token>` 响应头返回，成功后更新 `last_login_at`，响应体返回 `tokenType`、`expiresIn` 和用户公开信息。
- `usersRouter` 已创建但尚未注册具体路由；`services/user.ts` 仍为空，`repositories/auth.ts` 已实现登录查询和最后登录时间更新。
- JWT 签发、验证工具和 `JWT_SECRET` 校验已完成，并已接入登录流程；认证中间件尚未实现。
- 默认数据库为 SQLite，启动时验证连接，不自动执行建表脚本。
- 三种数据库的用户表建表脚本已存在；当前没有迁移执行器。
- `debug` 当前为 `true`，CORS 当前允许所有来源。
- 项目当前不是 Git 仓库，也没有测试文件。


