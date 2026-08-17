/**
 * 包装异步路由处理器，将 Promise 异常自动交给全局错误处理器。
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
