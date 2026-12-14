# ai-gateway-ui

企业 AI 网关管理台（Vue 3 + Vite + Element Plus）。  
后端仓库：`ai-gateway-api`。本仓独立 Git，后续迁 GitLab。

## 文档

- [docs/前端开发规范.md](docs/前端开发规范.md)
- [AGENTS.md](AGENTS.md)

## 一期页面

渠道、模型、路由策略、系统对接、API Key 管理、模型调用日志、账号、角色与菜单。

## 本地开发（脚手架就绪后）

```bash
pnpm install
pnpm dev
```

开发代理将 `/api` 转到本地网关（默认 `http://127.0.0.1:8080`）。

## 与后端协作

- 字段 `snake_case`；错误看 `error.code`
- 菜单来自 `GET /api/v1/user/menus`
- 产品字段与状态机以 `ai-gateway-api/docs/gateway-review` 为准
