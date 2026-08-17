/**
 * ESP32 设备数据访问层
 */
const db = require('../config/database');

const deviceModel = {
  upsert({ device_id, device_name, status }) {
    const existing = db.prepare('SELECT id FROM esp_devices WHERE device_id = ?').get(device_id);
    if (existing) {
      db.prepare("UPDATE esp_devices SET device_name = ?, status = ?, last_seen = datetime('now','localtime') WHERE device_id = ?")
        .run(device_name || null, status || 'online', device_id);
    } else {
      db.prepare("INSERT INTO esp_devices (device_id, device_name, status, last_seen) VALUES (?, ?, ?, datetime('now','localtime'))")
        .run(device_id, device_name || null, status || 'online');
    }
  },

  updateStatus(deviceId, status) {
    return db
      .prepare("UPDATE esp_devices SET status = ?, last_seen = datetime('now','localtime') WHERE device_id = ?")
      .run(status, deviceId).changes;
  },

  findAll() {
    return db.prepare('SELECT * FROM esp_devices ORDER BY last_seen DESC').all();
  }
};

module.exports = deviceModel;
