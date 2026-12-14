# ai-gateway-ui 智能体实施入口

企业 AI 网关 **管理台** 独立仓。后端：`D:\github\ai-gateway\ai-gateway-api`（同级目录 `../ai-gateway-api`）。  
产品原型只读参考：`ai-gateway-api/docs/gateway-review/`。

## 必读

| 文档 | 路径 |
| --- | --- |
| 前端开发规范 | [docs/前端开发规范.md](docs/前端开发规范.md) |
| 一期排期（在后端仓） | `../ai-gateway-api/docs/一期功能拆分与排期.md` |
| 技术实现（认证/菜单） | `../ai-gateway-api/docs/技术实现文档.md` |

## 一期页面

渠道、模型、路由策略、系统对接、API Key、模型调用日志、账号、角色与菜单。

## 规则摘要

- Vue 3 + Vite + TS + Element Plus + Pinia，基座建议 pure-admin-thin；接口集中在 `src/api/`，类型由 openapi-typescript 从后端生成。
- 登录/刷新/菜单走网关 `/api/v1/user/*`（转发 UCS）；按钮权限前端隐藏 + 后端校验。
- 不把本仓打进 api 镜像；迁 GitLab 后改 origin，禁止对保护分支 force push。
- 提交说明中文；不提交密钥。
