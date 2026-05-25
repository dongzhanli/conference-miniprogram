const db = require('better-sqlite3')('C:/conference-miniprogram/database/conference.db');
db.prepare("UPDATE tickets SET name='一般标准' WHERE name LIKE '%Standard%'").run();
db.prepare("UPDATE tickets SET name='会员标准' WHERE name LIKE '%VIP%'").run();
db.prepare("UPDATE tickets SET name='学生标准' WHERE name LIKE '%Student%'").run();
console.log(db.prepare('SELECT id,name FROM tickets').all());
db.close();
