/**
 * 轻量日志模块：控制台输出 + 按天写入文件（backend/logs/）
 * 生产可替换为 winston / pino 等成熟方案。
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');

function pad(n) {
  return String(n).padStart(2, '0');
}

function dateStamp(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function timestamp(date = new Date()) {
  return `${dateStamp(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, '0')}`;
}

let logStream = null;
function ensureStream() {
  if (logStream) return logStream;
  try {
    fs.mkdirSync(config.logDir, { recursive: true });
    const file = path.join(config.logDir, `app-${dateStamp()}.log`);
    logStream = fs.createWriteStream(file, { flags: 'a' });
  } catch (err) {
    // 日志不可用时静默降级到控制台
    logStream = null;
  }
  return logStream;
}

function write(level, message, meta) {
  const line = `[${timestamp()}] [${level}] ${message}${meta ? ' ' + JSON.stringify(meta) : ''}`;
  if (level === 'ERROR') {
    console.error(line);
  } else {
    console.log(line);
  }
  const stream = ensureStream();
  if (stream) {
    stream.write(line + '\n');
  }
}

const logger = {
  info: (message, meta) => write('INFO', message, meta),
  warn: (message, meta) => write('WARN', message, meta),
  error: (message, meta) => write('ERROR', message, meta),
  debug: (message, meta) => {
    if (config.env !== 'production') write('DEBUG', message, meta);
  }
};

module.exports = logger;
