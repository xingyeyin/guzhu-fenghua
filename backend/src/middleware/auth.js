/**
 * 认证中间件
 */
const authService = require('../services/auth.service');
const ApiError = require('../utils/ApiError');

function authenticateToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return next(new ApiError(401, '未提供 token'));
  }
  const decoded = authService.verifyToken(token);
  if (!decoded) {
    return next(new ApiError(401, '无效或过期的 token'));
  }
  try {
    const user = authService.getProfile(decoded.userId);
    req.user = user;
    req.userId = user.id;
    next();
  } catch (error) {
    next(new ApiError(401, '用户不存在'));
  }
}

function authenticateAdmin(req, res, next) {
  authenticateToken(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role !== 'admin') {
      return next(new ApiError(403, '需要管理员权限'));
    }
    next();
  });
}

/** 可选认证：登录则注入用户，未登录继续放行 */
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();
  const decoded = authService.verifyToken(token);
  if (decoded) {
    try {
      const user = authService.getProfile(decoded.userId);
      req.user = user;
      req.userId = user.id;
    } catch {
      // 忽略无效用户，按匿名处理
    }
  }
  next();
}

module.exports = { authenticateToken, authenticateAdmin, optionalAuth };
