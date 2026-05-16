const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

console.log('Starting DB init...');

const dbPath = path.join(__dirname, '../database/conference.db');
const sqlPath = path.join(__dirname, '../database/init.sql');

console.log('DB path:', dbPath);
console.log('SQL path:', sqlPath);

const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
  console.log('Created dir:', dbDir);
}

const db = new Database(dbPath);
console.log('DB opened');

const sql = fs.readFileSync(sqlPath, 'utf-8');
const statements = sql.split(';').filter(s => s.trim());
console.log('Statements:', statements.length);

statements.forEach((stmt, i) => {
  const trimmed = stmt.trim();
  if (!trimmed) return;
  try {
    db.exec(trimmed);
    console.log('OK:', i + 1, trimmed.substring(0, 30).replace(/\n/g, ' '));
  } catch (e) {
    console.log('ERR', i + 1, ':', e.message.substring(0, 60));
  }
});

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tables:', tables.map(t => t.name).join(', '));

db.close();
console.log('Done!');
