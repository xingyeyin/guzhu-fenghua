/**
 * 请求体校验辅助
 */
const ApiError = require('../utils/ApiError');

function requireFields(fields) {
  return (req, res, next) => {
    const missing = fields.filter((field) => req.body[field] === undefined || req.body[field] === null || req.body[field] === '');
    if (missing.length > 0) {
      return next(new ApiError(400, `缺少必填字段: ${missing.join(', ')}`));
    }
    next();
  };
}

module.exports = { requireFields };
