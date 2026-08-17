/**
 * 分页参数解析工具
 */
function getPagination(query, defaults = { page: 1, pageSize: 20, maxPageSize: 100 }) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || defaults.page);
  const pageSize = Math.min(
    defaults.maxPageSize,
    Math.max(1, Number.parseInt(query.pageSize, 10) || defaults.pageSize)
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}

module.exports = { getPagination };
