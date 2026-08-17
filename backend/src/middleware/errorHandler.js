/**
 * 全局错误处理
 */
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

function notFound(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: '接口不存在' });
  }
  next();
}

function errorHandler(err, req, res, next) {
  // 业务异常
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {})
    });
  }

  // multer 上传错误
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: '文件大小超出限制' });
  }

  // JSON 解析错误
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: '请求体不是合法的 JSON' });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: '请求体过大' });
  }

  logger.error('未处理异常', { message: err.message, stack: err.stack });

  if (res.headersSent) return next(err);
  return res.status(500).json({ error: '服务器内部错误' });
}

module.exports = { notFound, errorHandler };
