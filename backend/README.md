# 古筑风华 - 后端服务

基于 Node.js + Express + SQLite 的分层架构后端，为古建筑可视化项目提供数据持久化、认证、收藏、统计图表、地图标记、AI 对话（ESP32 智能体）等能力。

## 技术栈

- Node.js ≥ 22.5（内置 `node:sqlite`，零外部数据库依赖）
- Express 4 + CORS + JWT + bcrypt
- SQLite（WAL 模式、外键约束、自动建表）
- multer（图片/视频/3D 模型上传）
- xlsx（数据导出）

## 目录结构

```
backend/
├── src/
│   ├── server.js          # 启动入口（HTTP + ESP32 TCP）
│   ├── app.js             # Express 应用装配
│   ├── config/            # 环境配置 / SQLite 连接与建表
│   ├── routes/            # 路由定义
│   ├── controllers/       # 控制器（HTTP 层）
│   ├── services/          # 业务逻辑层
│   ├── models/            # 数据访问层
│   ├── middleware/        # 认证/限流/安全/错误处理
│   └── utils/             # 日志/异常/分页等工具
├── data/                  # heritage.db（本地数据库，自动生成）
├── uploads/               # 管理端上传文件
├── scripts/               # 数据入库、流水线脚本
├── tests/                 # 接口测试（node --test）
├── pipeline/              # 3D 建模数据流水线（Python）
├── .env                   # 本地环境配置（勿提交）
└── .env.example           # 配置示例
```

## 快速开始

```bash
npm install          # 安装依赖（node_modules 已随项目附带时可跳过）
npm run seed         # 初始化数据库并导入 388 座建筑数据
npm start            # 启动服务（默认 http://localhost:3001）
npm test             # 运行接口测试
```

首次启动也可直接双击 `start.bat`。

## 配置说明

复制 `.env.example` 为 `.env` 并按需修改：

| 变量 | 说明 |
| --- | --- |
| `PORT` | 服务端口（默认 3001） |
| `DB_PATH` | SQLite 数据库文件路径 |
| `JWT_SECRET` | 登录令牌密钥（生产环境务必更换） |
| `DEEPSEEK_API_KEY` | AI 对话/ESP32 智能体所用大模型密钥 |
| `MAP_API_KEY` | 在线地图服务代理密钥 |
| `ESP_TCP_PORT` | ESP32 TCP 端口（默认 3002） |

## 接口文档

完整 API 文档见 [docs/API.md](../docs/API.md)。

## 默认账号

管理员：`admin / admin123`（首次 `npm run seed` 时创建，请尽快修改）。
