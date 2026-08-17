# 古筑风华 · 中国古建筑数字遗产可视化平台

> 2026 中国计算机设计大赛参赛作品 · 前后端分离重构版

本项目以中国古建筑（全国重点文物保护单位等）为对象，构建集 **数字地图、图文展示、3D 模型、AI 智能讲解、用户收藏、管理后台、数据统计** 于一体的可视化平台。本次重构将项目升级为**前后端分离 + 本地 SQLite 数据库**的工业级结构。

## 项目结构

```
2026067493-参赛作品文件夹/
├── frontend/                # 前端（静态站点 + 页面 + 资源）
│   ├── index.html           # 首页
│   ├── ditu.html            # 数字地图（标记/状态由后端持久化）
│   ├── guji.html            # 古籍/匠作等文化内容页
│   ├── gerenzhongxin.html   # 个人中心（收藏同步后端）
│   ├── admin.html           # 管理后台（建筑/构件/用户/导出）
│   ├── ai.html / ai_agent.html  # AI 助手 / ESP32 智能体控制台
│   ├── buildings/           # 393 个古建筑详情页
│   ├── *.html               # 500+ 遗产/文化详情页
│   ├── images/ videos/      # 图片与视频资源
│   ├── css/ js/             # 样式与前端脚本
│   └── data/                # 前端数据（buildings_info.json 等）
├── backend/                 # 后端 API 服务（Express + SQLite）
│   ├── src/                 # 分层代码（routes/controllers/services/models）
│   ├── data/heritage.db     # 本地数据库（建筑/用户/收藏/统计/地图状态）
│   ├── scripts/             # 数据入库与工具脚本
│   └── tests/               # 接口测试
├── docs/                    # 架构 / API / 部署文档
├── esp32_firmware/          # ESP32 硬件端代码与文档
├── scripts/                 # 项目辅助脚本（3D 模型服务等）
├── .tools/                  # 运维工具（隧道/部署）
└── install_start.bat        # 一键安装启动
```

## 快速启动

**方式一（推荐）：一键脚本**

双击 `install_start.bat`，自动完成依赖安装、数据库初始化与启动，浏览器打开 `http://localhost:3001/`。

**方式二：手动**

```bash
cd backend
npm install
npm run seed     # 首次初始化数据库（388 座建筑 + 管理员）
npm start        # http://localhost:3001
```

> 要求 Node.js ≥ 22.5（数据库使用 Node 内置 SQLite，**无需安装 MySQL**）。

> 说明：`frontend/videos/` 与 `frontend/images/` 为大体积媒体素材（约 15GB），未纳入 GitHub 仓库；本地运行时请保留或自行补充素材。

## 默认账号

- 管理员：`admin / admin123`
- 普通用户：注册即可

## 核心能力（本次重构新增/升级）

| 能力 | 说明 |
| --- | --- |
| 前后端分离 | 前端静态站点 + 后端 REST API，同一服务托管，亦可独立部署 |
| 本地数据库 | SQLite 单文件，WAL 模式，自动建表，无需数据库服务器 |
| 数据持久化 | 收藏/用户/建筑编辑/访问统计全部写入后端数据库 |
| 地图状态保存 | 地图中心点/缩放级别保存到后端，跨设备恢复（`/api/map/state`） |
| 图表数据后端化 | 分类/省份/热门建筑等图表数据由数据库实时计算（`/api/stats/*`） |
| 管理后台 | 建筑/构件 CRUD、用户列表、xlsx 导出、文件上传 |
| 工业级后端 | 分层架构、JWT 认证、限流、安全头、统一错误处理、日志、接口测试 |

## 文档索引

- [架构说明](docs/ARCHITECTURE.md)
- [API 文档](docs/API.md)
- [部署指南](docs/DEPLOYMENT.md)
- [项目说明（原始）](docs/项目说明文档.md)
- [后端说明](backend/README.md)
