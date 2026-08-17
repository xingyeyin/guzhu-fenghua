/**
 * 业务异常类型
 * 控制器/服务层抛出后由全局错误处理器统一转换为 HTTP 响应。
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP 状态码
   * @param {string} message 错误信息
   * @param {object} [details] 附加信息（如字段校验错误）
   */
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
