/**
 * 集中式配置管理
 * 所有环境变量在此统一读取、校验并设置默认值，
 * 业务代码一律从本模块获取配置，禁止直接访问 process.env。
 */
const path = require('path');
const dotenv = require('dotenv');

// 加载 backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parseIntEnv(name, defaultValue) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return defaultValue;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

const config = Object.freeze({
  env: process.env.NODE_ENV || 'development',
  port: parseIntEnv('PORT', 3001),
  dbPath: path.resolve(__dirname, '../../', process.env.DB_PATH || './data/heritage.db'),
  jwt: {
    secret: process.env.JWT_SECRET || 'ancient_building_jwt_secret_key_2024',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  deepseekApiKey: process.env.DEEPSEEK_API_KEY || '',
  mapApiKey: process.env.MAP_API_KEY || '',
  espTcpPort: parseIntEnv('ESP_TCP_PORT', 3002),
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './uploads'),
  logDir: path.resolve(__dirname, '../../', process.env.LOG_DIR || './logs'),
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123'
  },
  // 静态站点根目录（前端）
  frontendRoot: path.resolve(__dirname, '../../../frontend'),
  // 安全限制
  bodyLimit: '10mb',
  rateLimit: {
    windowMs: 60 * 1000,
    max: 300
  },
  authRateLimit: {
    windowMs: 60 * 1000,
    max: 20
  }
});

module.exports = config;
