# ai-gateway-ui

企业 AI 网关管理台（Vue 3 + Vite + TS + Element Plus + Pinia）。

## 开发

```bash
pnpm install
pnpm dev        # http://localhost:5173，/api 代理到 127.0.0.1:8080
```

前置：后端网关已在 `127.0.0.1:8080` 运行（见 `ai-gateway-api` README）。
登录使用用户中心（UCS）工号（`ZR` + 8 位数字）与密码；口令由 UCS 校验，本系统不存储。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 开发服务器（含 /api 代理） |
| `pnpm typecheck` | vue-tsc 严格类型检查 |
| `pnpm build` | 生产构建（`dist/`） |
| `pnpm gen:schema` | 从运行中的后端 `/api/openapi.json` 重新生成 `src/api/schema.d.ts`（后端接口变更后必跑） |

## 结构约定

- `src/api/` 接口层，统一走 `src/utils/request.ts`；字段 `snake_case` 与后端一致
- `src/views/` 页面按菜单域分目录：`channels` / `models` / `routing` / `systems` / `api-keys` / `call-logs` / `accounts` / `roles`
- 按钮权限：`v-permission="'channel:edit'"`（显隐用；后端独立校验才是安全边界）
- 登录态：access token 存内存 + sessionStorage；401 自动刷新一次并重放，失败回登录页
- 错误：后端错误封套 `{error:{code,message,details,request_id}}` 统一在 request 层规范化

详细规范见 [docs/前端开发规范.md](docs/前端开发规范.md)。
