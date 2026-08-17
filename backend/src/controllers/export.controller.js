/**
 * 数据导出接口控制器（xlsx）
 */
const xlsx = require('xlsx');
const db = require('../config/database');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const EXPORT_TABLES = {
  buildings: { table: 'buildings', filename: 'buildings.xlsx', sheet: '古建筑数据' },
  components: { table: 'components', filename: 'components.xlsx', sheet: '构件数据' },
  users: {
    table: 'users',
    filename: 'users.xlsx',
    sheet: '用户数据',
    columns: 'id, username, email, role, created_at'
  },
  favorites: { table: 'favorites', filename: 'favorites.xlsx', sheet: '收藏数据' },
  visits: { table: 'visit_logs', filename: 'visits.xlsx', sheet: '访问记录' }
};

exports.exportTable = asyncHandler(async (req, res) => {
  const type = req.params.type;
  const spec = EXPORT_TABLES[type];
  if (!spec) throw new ApiError(400, '不支持的导出类型');

  const rows = spec.columns
    ? db.prepare(`SELECT ${spec.columns} FROM ${spec.table}`).all()
    : db.prepare(`SELECT * FROM ${spec.table}`).all();

  const worksheet = xlsx.utils.json_to_sheet(rows);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, spec.sheet);
  const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Disposition', `attachment; filename=${spec.filename}`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
});
