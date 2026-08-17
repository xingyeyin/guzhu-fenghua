/**
 * 知识库数据访问层
 */
const db = require('../config/database');

const knowledgeModel = {
  findAll(limit = 500) {
    return db.prepare('SELECT * FROM knowledge_base ORDER BY id DESC LIMIT ?').all(limit);
  },

  findById(id) {
    return db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id) || null;
  },

  create({ question, answer, category }) {
    return db
      .prepare('INSERT INTO knowledge_base (question, answer, category) VALUES (?, ?, ?)')
      .run(question, answer, category || '通用').lastInsertRowid;
  },

  update(id, { question, answer, category }) {
    return db
      .prepare('UPDATE knowledge_base SET question = ?, answer = ?, category = ? WHERE id = ?')
      .run(question, answer, category, id).changes;
  },

  remove(id) {
    return db.prepare('DELETE FROM knowledge_base WHERE id = ?').run(id).changes;
  }
};

module.exports = knowledgeModel;
