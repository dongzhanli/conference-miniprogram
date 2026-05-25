const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../../database/conference.db');
const db = new Database(dbPath);

// 开启 WAL 模式
db.pragma('journal_mode = WAL');

console.log('SQLite connected:', dbPath);

// 添加兼容 mysql2 的 query 方法
db.query = function(sql, params = []) {
  sql = sql.trim();
  if (sql.toUpperCase().startsWith('SELECT') || sql.toUpperCase().startsWith('PRAGMA')) {
    const rows = db.prepare(sql).all(...params);
    return Promise.resolve([rows, []]);
  } else if (sql.toUpperCase().startsWith('INSERT')) {
    const info = db.prepare(sql).run(...params);
    return Promise.resolve([{ insertId: info.lastInsertRowid, affectedRows: info.changes }]);
  } else {
    const info = db.prepare(sql).run(...params);
    return Promise.resolve([{ affectedRows: info.changes }]);
  }
};

module.exports = db;
