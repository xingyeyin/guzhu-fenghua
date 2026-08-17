/**
 * 后台操作日志数据访问层
 */
const db = require('../config/database');

const adminLogModel = {
  create({ user_id, action, target_table, target_id, content }) {
    return db
      .prepare('INSERT INTO admin_logs (user_id, action, target_table, target_id, content) VALUES (?, ?, ?, ?, ?)')
      .run(user_id, action || null, target_table || null, target_id || null, content || null)
      .lastInsertRowid;
  },

  findAll(limit = 200) {
    return db
      .prepare(`
        SELECT l.*, u.username
        FROM admin_logs l LEFT JOIN users u ON u.id = l.user_id
        ORDER BY l.id DESC LIMIT ?
      `)
      .all(limit);
  }
};

module.exports = adminLogModel;
