/**
 * 站点设置/图表地图配置持久化层
 * 用于“网页版数据保存后端修改”与“图表地图保存后端位置”：
 * 前端把地图中心点/缩放级别、图表配置等以 JSON 形式保存到后端。
 */
const db = require('../config/database');

const settingModel = {
  get(key) {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
  },

  getJson(key) {
    const value = this.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  },

  set(key, value) {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    db.prepare(`
      INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now','localtime'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now','localtime')
    `).run(key, serialized);
  },

  remove(key) {
    return db.prepare('DELETE FROM settings WHERE key = ?').run(key).changes;
  }
};

module.exports = settingModel;
