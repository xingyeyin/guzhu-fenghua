# 系统架构说明

## 总体架构

```mermaid
flowchart LR
    U[浏览器用户] -->|HTTP / 静态页面| FE[前端 frontend/]
    U -->|REST API /api/*| BE[后端 backend/]
    FE -->|fetch / XMLHttpRequest| BE
    BE --> DB[(SQLite\nbackend/data/heritage.db)]
    BE --> ESP[ESP32 设备\nTCP :3002]
    ESP -->|问答/心跳| BE
    BE --> AI[DeepSeek API]
    BE --> MAP[在线地图 API]
```

## 后端分层

```
HTTP 请求
   │
   ▼
middleware/     认证(JWT)、限流、安全头、gzip、请求日志
   │
   ▼
routes/         路由定义与参数入口
   │
   ▼
controllers/    HTTP 层：解析/校验/响应
   │
   ▼
services/       业务逻辑：规则、事务、外部 API 调用
   │
   ▼
models/         数据访问：SQL 封装（node:sqlite 预编译语句）
   │
   ▼
SQLite          本地数据库（WAL 模式、外键约束）
```

## 数据库设计

| 表 | 用途 |
| --- | --- |
| `users` | 用户与角色（admin/visitor） |
| `buildings` | 古建筑主数据（名称/分类/朝代/省份/坐标/图文/图片视频） |
| `components` | 建筑构件明细 |
| `favorites` | 用户收藏（user_id + building_id 唯一） |
| `visit_logs` | 访问记录（统计图表数据源） |
| `knowledge_base` | AI 知识库 |
| `esp_devices` / `esp_conversations` | ESP32 设备与对话记录 |
| `settings` | 站点设置：地图状态、图表配置等（key-value JSON） |
| `admin_logs` | 后台操作审计日志 |

## 数据流示例

**收藏持久化：**
详情页点击收藏 → `FavoritesManager`（favorites.js）→ `POST /api/favorites/add/:name` → 服务层按名称/ID 解析建筑 → 写入 `favorites` 表 → 个人中心/详情页从后端读取，跨设备一致。

**地图状态保存：**
地图拖动/缩放 → `ditu.html` 收集 center/zoom → `PUT /api/map/state` → 写入 `settings` 表 → 下次打开任意设备自动恢复。

**统计图表：**
管理后台请求 `GET /api/stats/*` → 服务层实时聚合 `buildings` / `visit_logs` / `favorites` → 返回图表所需数据，前端 ECharts 渲染。

## 前端说明

- 页面均为原生 HTML/CSS/JS，无构建步骤，便于参赛演示与局域网部署。
- `js/auth.js`：登录/注册/JWT 会话。
- `js/favorites.js`：收藏模块（后端优先、localStorage 离线兜底）。
- `js/api.js`：统一 API 客户端（可选引入）。
- 地图页使用 Leaflet + 天地图瓦片；图表使用 ECharts（CDN）。
