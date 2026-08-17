/**
 * 安全与性能中间件
 * - 安全响应头
 * - 敏感路径拦截
 * - 文本响应 gzip 压缩（媒体文件保持原样以支持 Range 请求）
 */
const path = require('path');
const zlib = require('zlib');
const logger = require('../utils/logger');

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.removeHeader('X-Powered-By');
  next();
}

const SENSITIVE_PATH_PATTERNS = [
  /[\\/]node_modules[\\/]/i,
  /[\\/]backend[\\/]src[\\/]/i,
  /[\\/]\.tools[\\/]/i,
  /[\\/]\.git[\\/]/i,
  /[\\/]logs[\\/]/i,
  /\.env$/i,
  /\.db$/i,
  /\.db-wal$/i,
  /\.db-shm$/i
];

function blockSensitivePaths(req, res, next) {
  try {
    const pathname = decodeURIComponent(req.path);
    if (SENSITIVE_PATH_PATTERNS.some((pattern) => pattern.test(pathname))) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  } catch {
    return res.status(400).json({ error: 'Bad Request' });
  }
}

const COMPRESSIBLE_TYPES = /^(text\/|application\/(json|javascript|x-javascript|xml|svg\+xml))/i;

function shouldCompress(res) {
  if (res.statusCode === 204 || res.statusCode === 304) return false;
  if (res.getHeader('Content-Encoding')) return false;
  return COMPRESSIBLE_TYPES.test(String(res.getHeader('Content-Type') || ''));
}

function gzipCompression(req, res, next) {
  if (!/\bgzip\b/i.test(req.headers['accept-encoding'] || '')) return next();

  const rawWrite = res.write.bind(res);
  const rawEnd = res.end.bind(res);
  let gzip = null;

  res.write = function (chunk, encoding, callback) {
    if (!gzip && shouldCompress(res)) {
      gzip = zlib.createGzip();
      res.setHeader('Content-Encoding', 'gzip');
      res.removeHeader('Content-Length');
      res.setHeader('Vary', 'Accept-Encoding');
      gzip.on('data', (data) => rawWrite(data));
      gzip.on('end', () => rawEnd());
      gzip.on('error', () => rawEnd());
    }
    if (gzip) return gzip.write(chunk, encoding, callback);
    return rawWrite(chunk, encoding, callback);
  };

  res.end = function (chunk, encoding, callback) {
    if (chunk !== undefined && chunk !== null) {
      res.write(chunk, encoding);
    }
    if (gzip) {
      gzip.end();
      return;
    }
    return rawEnd(encoding, callback);
  };

  next();
}

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    logger.debug('HTTP 请求', {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration: `${Date.now() - start}ms`
    });
  });
  next();
}

module.exports = {
  securityHeaders,
  blockSensitivePaths,
  gzipCompression,
  requestLogger
};
