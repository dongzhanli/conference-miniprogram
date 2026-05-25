const db = require('../config/db');
const { success, error } = require('../utils/response');

exports.list = async (ctx) => {
  const { status, keyword, page = 1, pageSize = 10 } = ctx.query;
  const offset = (page - 1) * pageSize;
  let sql = 'SELECT * FROM conferences WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (keyword) { sql += ' AND title LIKE ?'; params.push('%' + keyword + '%'); }
  sql += ' ORDER BY start_time DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), parseInt(offset));
  const [rows] = await db.query(sql, params);
  ctx.body = success(rows);
};

exports.detail = async (ctx) => {
  const { id } = ctx.params;
  const [rows] = await db.query('SELECT * FROM conferences WHERE id = ?', [id]);
  if (!rows.length) return ctx.body = error('会议不存在');
  const [tickets] = await db.query('SELECT * FROM tickets WHERE conference_id = ? AND status = 1', [id]);
  // 浏览量 +1
  await db.query('UPDATE conferences SET view_count = view_count + 1 WHERE id = ?', [id]);
  ctx.body = success({ ...rows[0], tickets });
};

exports.create = async (ctx) => {
  const { title, start_time, end_time, location, description, status } = ctx.request.body;
  const [result] = await db.query(
    'INSERT INTO conferences (title, start_time, end_time, location, description, status) VALUES (?, ?, ?, ?, ?, ?)',
    [title, start_time, end_time, location, description, status || 1]
  );
  ctx.body = success({ id: result.insertId }, '创建成功');
};

exports.update = async (ctx) => {
  const { id } = ctx.params;
  const fields = ctx.request.body;
  const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
  const vals = [...Object.values(fields), id];
  await db.query(`UPDATE conferences SET ${sets} WHERE id = ?`, vals);
  ctx.body = success(null, '更新成功');
};

exports.remove = async (ctx) => {
  const { id } = ctx.params;
  await db.query('UPDATE conferences SET status = 4 WHERE id = ?', [id]);
  ctx.body = success(null, '已取消');
};
