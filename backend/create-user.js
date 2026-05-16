const Database = require('better-sqlite3');
const db = new Database('../database/conference.db');
db.exec("INSERT OR IGNORE INTO users (id, phone, name) VALUES (1, '13800138000', '测试用户')");
console.log('User created, id:', db.prepare('SELECT * FROM users WHERE id = 1').get());
db.close();
