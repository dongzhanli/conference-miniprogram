const db = require('better-sqlite3')('C:/conference-miniprogram/database/conference.db');
const insertTicket = db.prepare('INSERT INTO tickets (conference_id, name, price, quota, description) VALUES (?, ?, ?, ?, ?)');
insertTicket.run(1, 'Standard', 1000, 100, 'Full access');
insertTicket.run(1, 'VIP', 2000, 50, 'Front row');
insertTicket.run(1, 'Student', 500, 30, 'Student pass');
console.log('done');
console.log('tickets:', db.prepare('SELECT id,name,conference_id FROM tickets').all());
