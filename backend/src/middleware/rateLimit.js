/**
 * 内存版滑动窗口限流
 * 生产环境可替换为 express-rate-limit + Redis。
 */
const ApiError = require('../utils/ApiError');

function createRateLimiter({ windowMs = 60000, max = 300 }) {
  const buckets = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (now - bucket.resetAt >= windowMs) buckets.delete(key);
    }
  }, windowMs);
  timer.unref();

  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || now - bucket.resetAt >= windowMs) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      res.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      return next(new ApiError(429, '请求过于频繁，请稍后再试'));
    }
    next();
  };
}

module.exports = { createRateLimiter };
