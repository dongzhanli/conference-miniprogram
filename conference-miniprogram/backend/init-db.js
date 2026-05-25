const db = require('better-sqlite3')('C:/conference-miniprogram/database/conference.db');
const fs = require('fs');
const sql = fs.readFileSync('C:/conference-miniprogram/database/init.sql', 'utf8');
db.exec(sql);
console.log('数据库初始化完成');
console.log(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all());
