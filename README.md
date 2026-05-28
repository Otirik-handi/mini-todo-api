# Mini TODO API

一个用原生 Node.js（零依赖）构建的 RESTful TODO API，包含自定义中间件引擎和路由系统。

## 功能特性

- **完整的 CRUD 操作** — 单条及批量删除
- **自定义中间件引擎** — 洋葱圈模型，支持串联执行
- **路由器（Router）** — 支持动态路径参数 `:id`、路由分组/前缀
- **请求验证** — 字段类型、必填、长度范围校验
- **分页、过滤、排序** — 关键词搜索、完成状态过滤、优先级排序
- **Rate Limiting** — 基于 IP 的限流，携带限流响应头
- **CORS** — 跨域支持，含预检请求处理
- **统一错误处理** — 自定义错误类 `AppError` / `NotFoundError` / `ValidationError`，全局捕获

## 技术栈

| 类别 | 内容 |
|------|------|
| 运行时 | Node.js (原生 http 模块) |
| 语言 | TypeScript (通过 `tsx` 直接运行) |
| 外部依赖 | 零 |

## 快速开始

```bash
npx tsx src/index.ts
```

服务器默认运行在 `http://localhost:3000`。

## API 文档

### 获取所有 TODO

```
GET /api/todos?page=1&limit=10&completed=true&order=desc&search=学习
```

**查询参数：**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | number | 1 | 页码 |
| limit | number | 10 | 每页条数 |
| completed | boolean | - | 按完成状态过滤 |
| order | "asc"\|"desc" | desc | 优先级排序方向 |
| search | string | - | 标题关键词搜索 |

**响应：** `200 OK`

```json
{
  "data": [
    {
      "id": 1,
      "title": "学习 Node.js",
      "completed": false,
      "priority": 3,
      "createdAt": "2026-05-28T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPage": 1
  }
}
```

---

### 获取单个 TODO

```
GET /api/todos/:id
```

**响应：** `200 OK`

```json
{
  "data": {
    "id": 1,
    "title": "学习 Node.js",
    "completed": false,
    "priority": 3,
    "createdAt": "2026-05-28T10:00:00.000Z"
  }
}
```

**错误响应：** `404 Not Found`

```json
{ "error": "TODO 不存在" }
```

---

### 创建 TODO

```
POST /api/todos
Content-Type: application/json

{
  "title": "学习 Node.js",
  "priority": 3
}
```

**请求体：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 是 | 标题，至少 1 个字符 |
| priority | number | 否 | 优先级 1-5，默认 3 |

**响应：** `201 Created`

```json
{
  "data": {
    "id": 1,
    "title": "学习 Node.js",
    "completed": false,
    "priority": 3,
    "createdAt": "2026-05-28T10:00:00.000Z"
  }
}
```

---

### 更新 TODO

```
PUT /api/todos/:id
Content-Type: application/json

{
  "title": "学习 Node.js 高级特性",
  "completed": true,
  "priority": 5
}
```

**请求体：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 标题，至少 1 个字符 |
| completed | boolean | 否 | 完成状态 |
| priority | number | 否 | 优先级 1-5 |

**响应：** `200 OK`

```json
{
  "data": {
    "id": 1,
    "title": "学习 Node.js 高级特性",
    "completed": true,
    "priority": 5,
    "createdAt": "2026-05-28T10:00:00.000Z",
    "updatedAt": "2026-05-28T11:00:00.000Z"
  }
}
```

---

### 删除单个 TODO

```
DELETE /api/todos/:id
```

**响应：** `204 No Content`

---

### 批量删除 TODO

```
DELETE /api/todos
Content-Type: application/json

{
  "ids": [1, 2, 3]
}
```

**请求体：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ids | number[] | 是 | 要删除的 ID 数组 |

**响应：** `204 No Content`

---

## 架构说明

### 中间件引擎（洋葱圈模型）

基于 `MiddlewareEngine` 实现，中间件按注册顺序串联执行，每个中间件调用 `next()` 进入下一层：

```
请求 → Logger → RateLimiter → CORS → JSON Parser → Router → 路由处理
                                                         ↓
响应 ← Logger ← RateLimiter ← CORS ← JSON Parser ← 错误处理
```

注册顺序决定了执行层级：

1. **errorHandler** — 最外层，包裹所有中间件，捕获未被处理的错误
2. **logger** — 请求日志，响应结束时记录状态码和耗时
3. **rateLimiter** — 基于客户端 IP 的限流，超限返回 429
4. **cors** — 跨域头设置，OPTIONS 预检请求直接返回
5. **jsonParser** — 解析 `PUT/POST/PATCH` 请求的 JSON 体，注入 `req.body`

### 路由匹配

`Router` 类实现路径匹配，支持 `:param` 动态参数：

| 路由 | 匹配路径 | params |
|------|----------|--------|
| `/api/todos` | `/api/todos` | `{}` |
| `/api/todos/:id` | `/api/todos/42` | `{ id: "42" }` |

查询参数（`?page=1&limit=10`）自动解析为 `req.query`。

### 错误处理

自定义错误类层次：

```
Error
 └─ AppError (statusCode)
     ├─ NotFoundError (404)
     └─ ValidationError (422)
```

路由中抛出或 `throw` 的错误会被全局 `errorHandler` 捕获，开发环境下返回 `stack` 信息。

## 项目结构

```
src/
├── index.ts                  # 入口：注册中间件、启动服务器
├── middleware.ts             # MiddlewareEngine 实现
├── router.ts                 # Router：注册、分组、路径匹配
├── types.d.ts                # IncomingMessage 类型扩展
├── errors/
│   └── app-errors.ts         # 自定义错误类
├── middlewares/
│   ├── cors.ts               # CORS 中间件
│   ├── error-handler.ts      # 全局错误处理
│   ├── json-parser.ts        # JSON 请求体解析
│   ├── logger.ts             # 请求日志
│   └── rate-limiter.ts       # IP 限流
├── routes/
│   └── todos.ts              # TODO 路由处理器
└── utils/
    ├── response.ts           # sendJSON 响应工具
    └── validator.ts          # 请求体验证
```

## 学到了什么

- **零依赖构建 Web 服务** — 使用 `node:http` 原生模块搭建 API，理解底层请求/响应模型
- **中间件模式** — 洋葱圈模型的设计与实现，中间件的执行顺序对请求流程的影响
- **路由设计** — 路径匹配算法（`:id` 动态参数）、路由分组与合并
- **防御性编程** — 输入验证（类型、边界、必填）、安全处理（请求体大小限制、限流）
- **错误处理策略** — 自定义错误类层次、全局统一错误捕获、开发/生产环境差异化返回
