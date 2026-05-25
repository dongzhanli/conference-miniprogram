const Database = require('better-sqlite3');
const db = new Database('C:/conference-miniprogram/database/conference.db');
const dayjs = require('dayjs');

const now = dayjs().format('YYYY-MM-DD HH:mm:ss');

// 插入测试会议
const conf = db.prepare(`INSERT INTO conferences (title, description, start_time, end_time, location, address, organizer, max_participants, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
 '2026中国人工智能大会',
 '聚焦AI前沿技术与产业应用',
 '2026-08-15 09:00:00',
 '2026-08-17 18:00:00',
 '北京国家会议中心',
 '北京市朝阳区天辰东路7号',
 '中国人工智能学会',
 500,
 1,
 now,
 now
);

console.log('会议插入成功，ID:', conf.lastInsertRowid);

// 插入票种
db.prepare(`INSERT INTO tickets (conference_id, name, description, price, quota, sold_count, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
 conf.lastInsertRowid,
 '普通票',
 '含会议资料、午餐',
 500,
 200,
 0,
 1,
 now,
 now
);

db.prepare(`INSERT INTO tickets (conference_id, name, description, price, quota, sold_count, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
 conf.lastInsertRowid,
 'VIP票',
 '含会议资料、午餐、晚宴',
 1000,
 50,
 0,
 1,
 now,
 now
);

console.log('票种插入成功');
db.close();