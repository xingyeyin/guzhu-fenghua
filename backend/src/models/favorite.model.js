/**
 * 收藏数据访问层
 */
const db = require('../config/database');

const favoriteModel = {
  findByUserId(userId) {
    return db
      .prepare(`
        SELECT f.id AS favorite_id, f.created_at AS favorited_at,
               b.id, b.name, b.category, b.province, b.image_url, b.page_url
        FROM favorites f
        JOIN buildings b ON b.id = f.building_id
        WHERE f.user_id = ?
        ORDER BY f.created_at DESC
      `)
      .all(userId);
  },

  add(userId, buildingId) {
    const result = db
      .prepare('INSERT OR IGNORE INTO favorites (user_id, building_id) VALUES (?, ?)')
      .run(userId, buildingId);
    return result.changes;
  },

  remove(userId, buildingId) {
    return db
      .prepare('DELETE FROM favorites WHERE user_id = ? AND building_id = ?')
      .run(userId, buildingId).changes;
  },

  isFavorite(userId, buildingId) {
    const row = db
      .prepare('SELECT 1 AS found FROM favorites WHERE user_id = ? AND building_id = ?')
      .get(userId, buildingId);
    return Boolean(row);
  },

  countByBuilding() {
    return db
      .prepare(`
        SELECT b.id, b.name, COUNT(f.id) AS total
        FROM buildings b LEFT JOIN favorites f ON f.building_id = b.id
        GROUP BY b.id ORDER BY total DESC
      `)
      .all();
  }
};

module.exports = favoriteModel;
