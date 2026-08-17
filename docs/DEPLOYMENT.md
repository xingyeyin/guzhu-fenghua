# 部署指南

## 本地运行（比赛演示）

1. 安装 Node.js ≥ 22.5。
2. 双击 `install_start.bat` 或手动执行：
   ```bash
   cd backend
   npm install
   npm run seed
   npm start
   ```
3. 浏览器访问 `http://localhost:3001/`。

后端同时托管前端页面，同一端口即可访问全部功能。

## 局域网访问

后端监听 `0.0.0.0`，同一 WiFi 下的设备可直接访问 `http://<本机IP>:3001/`。

查询本机 IP：

```bash
ipconfig
```

## 公网访问（可选）

项目自带 Cloudflare Tunnel 工具（`.tools/`），可参考 `.tools/start_tunnel.bat` 将本地服务映射为公网 HTTPS 地址，用于异地演示。

## 数据备份

本地数据库为单文件：`backend/data/heritage.db`。

- 备份：直接复制该文件。
- 迁移：将文件复制到新环境相同路径后启动即可。
- 重置：停止服务后删除该文件，重新运行 `npm run seed`。

## 生产环境注意事项

- 修改 `.env` 中的 `JWT_SECRET` 为随机长字符串。
- 更换默认管理员密码（`admin / admin123`）。
- 如公网部署，建议在反向代理层启用 HTTPS。
- `.env` 已加入 `.gitignore`，请勿提交任何密钥。
- DeepSeek / 地图等第三方 API 密钥请妥善保管，泄露后及时在对应平台吊销。

## 目录依赖关系

后端启动时会自动挂载 `../frontend` 作为静态站点根目录；若需前后端完全分离部署，可将 `frontend/` 部署到任意静态服务器（Nginx 等），并将 `js/auth.js` 等脚本中的 API 地址指向后端域名。
