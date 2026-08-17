/**
 * 服务入口
 */
const app = require('./app');
const config = require('./config');
const logger = require('./utils/logger');
const espService = require('./services/esp.service');

const server = app.listen(config.port, '0.0.0.0', () => {
  logger.info(`后端服务已启动: http://0.0.0.0:${config.port}`);
  // 启动 ESP32 TCP 服务器（失败不阻塞主服务）
  try {
    espService.startTcpServer();
  } catch (error) {
    logger.warn('ESP32 TCP 服务器启动失败', { error: error.message });
  }
});

// 优雅退出
function shutdown(signal) {
  logger.info(`收到 ${signal}，正在优雅退出...`);
  server.close(() => {
    logger.info('HTTP 服务已关闭');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = server;
