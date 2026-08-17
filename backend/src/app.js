/**
 * Express 应用装配
 */
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const config = require('./config');
const apiRoutes = require('./routes');
const {
  securityHeaders,
  blockSensitivePaths,
  gzipCompression,
  requestLogger
} = require('./middleware/security');
const { createRateLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();

// 反向代理（Cloudflare Tunnel 等）下获取真实客户端 IP
app.set('trust proxy', 'loopback');

app.use(cors());
app.use(express.json({ limit: config.bodyLimit }));
app.use(express.urlencoded({ extended: true, limit: config.bodyLimit }));

// 安全响应头 / 敏感路径拦截 / gzip / 请求日志
app.use(securityHeaders);
app.use(gzipCompression);
app.use(requestLogger);
app.use(blockSensitivePaths);

// API 限流
app.use('/api', createRateLimiter(config.rateLimit));
app.use('/api/auth', createRateLimiter(config.authRateLimit));

// 业务 API
app.use('/api', apiRoutes);

// 上传文件静态访问（仅上传目录）
app.use('/uploads', express.static(config.uploadDir, {
  etag: true,
  maxAge: '7d'
}));

// 前端静态站点（前后端分离部署时由同一服务托管，便于局域网/公网演示）
if (fs.existsSync(config.frontendRoot)) {
  app.use(express.static(config.frontendRoot, {
    index: 'index.html',
    etag: true,
    maxAge: '1h',
    setHeaders(res, filePath) {
      const ext = filePath.split('.').pop().toLowerCase();
      if (ext === 'html') {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (['css', 'js', 'mjs'].includes(ext)) {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      } else if (['glb', 'gltf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'ico', 'mp4', 'webm'].includes(ext)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    }
  }));
  logger.info('前端静态资源已挂载', { root: config.frontendRoot });
} else {
  logger.warn('未找到 frontend 目录，仅提供 API 服务', { root: config.frontendRoot });
}

// 404 与全局错误处理
app.use(notFound);
app.use(errorHandler);

module.exports = app;
