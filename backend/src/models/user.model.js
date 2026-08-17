/**
 * 用户数据访问层
 */
const db = require('../config/database');

const PUBLIC_FIELDS = 'id, username, email, role, created_at';

const userModel = {
  findById(id) {
    return db.prepare(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`).get(id) || null;
  },

  findByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username) || null;
  },

  findByEmail(email) {
    if (!email) return null;
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email) || null;
  },

  create({ username, email, passwordHash, role = 'visitor' }) {
    const result = db
      .prepare('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(username, email || null, passwordHash, role);
    return result.lastInsertRowid;
  },

  update(id, { username, email, role }) {
    return db
      .prepare('UPDATE users SET username = ?, email = ?, role = ?, updated_at = datetime(\'now\',\'localtime\') WHERE id = ?')
      .run(username, email || null, role, id).changes;
  },

  remove(id) {
    return db.prepare('DELETE FROM users WHERE id = ?').run(id).changes;
  },

  list({ offset = 0, limit = 100 } = {}) {
    return db
      .prepare(`SELECT ${PUBLIC_FIELDS} FROM users ORDER BY id LIMIT ? OFFSET ?`)
      .all(limit, offset);
  },

  count() {
    return db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  }
};

module.exports = userModel;
