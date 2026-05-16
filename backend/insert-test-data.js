const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../database/conference.db');
const db = new Database(dbPath);

// 插入测试会议
const insertConference = db.prepare(`
  INSERT INTO conferences (title, start_time, end_time, location, description, status)
  VALUES (?, ?, ?, ?, ?, 1)
`);

insertConference.run(
  '2026钢铁行业数字化转型峰会',
  '2026-06-15 09:00:00',
  '2026-06-16 17:00:00',
  '北京国际会议中心',
  '探讨钢铁行业数字化转型的最新趋势和实践案例'
);

insertConference.run(
  '智能制造技术研讨会',
  '2026-07-01 09:00:00',
  '2026-07-01 17:00:00',
  '上海会展中心',
  '智能制造领域的最新技术分享'
);

// 插入测试票种
const insertTicket = db.prepare(`
  INSERT INTO tickets (conference_id, name, price, quota, description, status)
  VALUES (?, ?, ?, ?, ?, 1)
`);

insertTicket.run(1, '普通票', 500, 200, '含会议资料、午餐');
insertTicket.run(1, 'VIP票', 1000, 50, '含会议资料、午餐、晚宴');
insertTicket.run(2, '标准票', 300, 100, '含会议资料');

// 验证
const conferences = db.prepare('SELECT * FROM conferences').all();
console.log('插入会议数:', conferences.length);

const tickets = db.prepare('SELECT * FROM tickets').all();
console.log('插入票种数:', tickets.length);

db.close();
console.log('测试数据插入完成');
