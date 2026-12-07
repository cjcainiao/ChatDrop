// 后台用户接口控制器

import { Router } from "express"
import { success } from "../../core/result.ts"
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.ts"
import {
  backendUserQuerySchema,
  createBackendUserSchema,
  updateBackendUserSchema,
  userIdParamSchema,
} from "../../schemas/backend/users.ts"
import type {
  BackendUserQueryInput,
  CreateBackendUserInput,
  UpdateBackendUserInput,
  UserIdParamInput,
} from "../../schemas/backend/users.ts"
import {
  createBackendUserItem,
  deleteBackendUserItem,
  getBackendUserDetail,
  getBackendUserList,
  updateBackendUserItem,
} from "../../services/backend/users.ts"

export const backendUsersRouter = Router()

// GET /users：获取用户列表
backendUsersRouter.get(
  "/users",
  validateQuery(backendUserQuerySchema, "用户列表查询参数不合法"),
  async (_req, res) => {
    const query = res.locals.query as BackendUserQueryInput
    const data = await getBackendUserList(query)
    res.json(success(data, "获取用户列表成功"))
  }
)

// GET /users/:id：获取单个用户详情
backendUsersRouter.get(
  "/users/:id",
  validateParams(userIdParamSchema, "用户 ID 参数不合法"),
  async (_req, res) => {
    const { id } = res.locals.params as UserIdParamInput
    const data = await getBackendUserDetail(id)
    res.json(success(data, "获取用户详情成功"))
  }
)

// POST /users：创建新用户
backendUsersRouter.post(
  "/users",
  validateBody(createBackendUserSchema, "创建用户参数不合法"),
  async (req, res) => {
    const body = req.body as CreateBackendUserInput
    const data = await createBackendUserItem(body)
    res.status(201).json(success(data, "创建用户成功"))
  }
)

// PUT /users/:id：修改用户信息
backendUsersRouter.put(
  "/users/:id",
  validateParams(userIdParamSchema, "用户 ID 参数不合法"),
  validateBody(updateBackendUserSchema, "更新用户参数不合法"),
  async (req, res) => {
    const { id } = res.locals.params as UserIdParamInput
    const body = req.body as UpdateBackendUserInput
    const data = await updateBackendUserItem(id, body)
    res.json(success(data, "更新用户成功"))
  }
)

// DELETE /users/:id：删除用户
backendUsersRouter.delete(
  "/users/:id",
  validateParams(userIdParamSchema, "用户 ID 参数不合法"),
  async (_req, res) => {
    const { id } = res.locals.params as UserIdParamInput
    await deleteBackendUserItem(id)
    res.json(success(null, "删除用户成功"))
  }
)
