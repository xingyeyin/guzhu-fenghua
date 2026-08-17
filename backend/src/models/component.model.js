/**
 * 构件数据访问层
 */
const db = require('../config/database');

const componentModel = {
  findById(id) {
    return db.prepare('SELECT * FROM components WHERE id = ?').get(id) || null;
  },

  findByBuildingId(buildingId) {
    return db
      .prepare('SELECT * FROM components WHERE building_id = ? ORDER BY sort_order, id')
      .all(buildingId);
  },

  create({ building_id, name, type, material, techniques, description, image_url, sort_order = 0 }) {
    const result = db
      .prepare('INSERT INTO components (building_id, name, type, material, techniques, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(building_id, name, type || null, material || null, techniques || null, description || null, image_url || null, sort_order || 0);
    return result.lastInsertRowid;
  },

  update(id, data) {
    const sets = [];
    const params = [];
    for (const key of ['name', 'type', 'material', 'techniques', 'description', 'image_url', 'sort_order']) {
      if (data[key] !== undefined) {
        sets.push(`${key} = ?`);
        params.push(data[key]);
      }
    }
    if (sets.length === 0) return 0;
    params.push(id);
    return db.prepare(`UPDATE components SET ${sets.join(', ')} WHERE id = ?`).run(...params).changes;
  },

  remove(id) {
    return db.prepare('DELETE FROM components WHERE id = ?').run(id).changes;
  }
};

module.exports = componentModel;
