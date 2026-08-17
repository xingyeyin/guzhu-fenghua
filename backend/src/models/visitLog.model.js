/**
 * 访问记录数据访问层（用于统计图表）
 */
const db = require('../config/database');

const visitLogModel = {
  create({ user_id, building_id, page_url, ip_address, user_agent }) {
    return db
      .prepare('INSERT INTO visit_logs (user_id, building_id, page_url, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)')
      .run(user_id || null, building_id || null, page_url || null, ip_address || null, user_agent || null)
      .lastInsertRowid;
  },

  getStats(buildingId) {
    const cond = buildingId ? 'WHERE building_id = ?' : '';
    const params = buildingId ? [buildingId] : [];
    return {
      total: db.prepare(`SELECT COUNT(*) AS total FROM visit_logs ${cond}`).get(...params).total,
      today: db.prepare(`SELECT COUNT(*) AS total FROM visit_logs ${cond} ${cond ? 'AND' : 'WHERE'} date(created_at) = date('now','localtime')`).get(...params).total,
      uniqueUsers: db.prepare(`SELECT COUNT(DISTINCT user_id) AS total FROM visit_logs ${cond} ${cond ? 'AND' : 'WHERE'} user_id IS NOT NULL`).get(...params).total
    };
  },

  getTopBuildings(limit = 10) {
    return db
      .prepare(`
        SELECT b.id, b.name, b.province, b.category, COUNT(v.id) AS visits
        FROM buildings b LEFT JOIN visit_logs v ON v.building_id = b.id
        GROUP BY b.id ORDER BY visits DESC LIMIT ?
      `)
      .all(limit);
  },

  getTrend(days = 14) {
    return db
      .prepare(`
        SELECT date(created_at) AS day, COUNT(*) AS total
        FROM visit_logs
        WHERE date(created_at) >= date('now','localtime', ?)
        GROUP BY date(created_at) ORDER BY day
      `)
      .all(`-${days} days`);
  }
};

module.exports = visitLogModel;
