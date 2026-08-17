/**
 * 古建筑数据访问层
 */
const db = require('../config/database');

const buildingModel = {
  findAll({ category, province, keyword, status = 'active', offset = 0, limit = 1000 } = {}) {
    const conditions = ['status = ?'];
    const params = [status];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (province) {
      conditions.push('province = ?');
      params.push(province);
    }
    if (keyword) {
      conditions.push('(name LIKE ? OR description LIKE ? OR location LIKE ?)');
      const like = `%${keyword}%`;
      params.push(like, like, like);
    }

    const sql = `SELECT * FROM buildings WHERE ${conditions.join(' AND ')} ORDER BY id LIMIT ? OFFSET ?`;
    return db.prepare(sql).all(...params, limit, offset);
  },

  findById(id) {
    return db.prepare('SELECT * FROM buildings WHERE id = ?').get(id) || null;
  },

  findByName(name) {
    return db.prepare('SELECT * FROM buildings WHERE name = ?').get(name) || null;
  },

  create(data) {
    const result = db
      .prepare(`
        INSERT INTO buildings (
          name, category, dynasty, province, location, lng, lat,
          description, history, craft, features, protection_level,
          image_url, video_url, model_url, page_url, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.name, data.category || null, data.dynasty || null, data.province || null,
        data.location || null, data.lng ?? null, data.lat ?? null,
        data.description || null, data.history || null, data.craft || null,
        data.features || null, data.protection_level || null,
        data.image_url || null, data.video_url || null, data.model_url || null,
        data.page_url || null, data.status || 'active'
      );
    return result.lastInsertRowid;
  },

  update(id, data) {
    const allowed = [
      'name', 'category', 'dynasty', 'province', 'location', 'lng', 'lat',
      'description', 'history', 'craft', 'features', 'protection_level',
      'image_url', 'video_url', 'model_url', 'page_url', 'status'
    ];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        sets.push(`${key} = ?`);
        params.push(data[key]);
      }
    }
    if (sets.length === 0) return 0;
    sets.push("updated_at = datetime('now','localtime')");
    params.push(id);
    return db.prepare(`UPDATE buildings SET ${sets.join(', ')} WHERE id = ?`).run(...params).changes;
  },

  remove(id) {
    return db.prepare('DELETE FROM buildings WHERE id = ?').run(id).changes;
  },

  count(filters = {}) {
    const conditions = ['status = ?'];
    const params = [filters.status || 'active'];
    if (filters.category) {
      conditions.push('category = ?');
      params.push(filters.category);
    }
    if (filters.province) {
      conditions.push('province = ?');
      params.push(filters.province);
    }
    return db.prepare(`SELECT COUNT(*) AS total FROM buildings WHERE ${conditions.join(' AND ')}`).get(...params).total;
  },

  /** 地图标记：返回带坐标的建筑 */
  findMarkers() {
    return db
      .prepare("SELECT id, name, category, dynasty, province, lng, lat, page_url FROM buildings WHERE status = 'active' AND lng IS NOT NULL AND lat IS NOT NULL")
      .all();
  },

  /** 按省份聚合 */
  groupByProvince() {
    return db
      .prepare("SELECT province, COUNT(*) AS total FROM buildings WHERE status = 'active' AND province IS NOT NULL GROUP BY province ORDER BY total DESC")
      .all();
  },

  /** 按分类聚合 */
  groupByCategory() {
    return db
      .prepare("SELECT category, COUNT(*) AS total FROM buildings WHERE status = 'active' AND category IS NOT NULL GROUP BY category ORDER BY total DESC")
      .all();
  }
};

module.exports = buildingModel;
