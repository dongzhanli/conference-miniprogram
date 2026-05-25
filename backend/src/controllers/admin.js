const db = require('../config/db');
const { success, error } = require('../utils/response');

exports.dashboard = async (ctx) => {
  const [[{ total_users }]] = await db.query('SELECT COUNT(*) as total_users FROM users');
  const [[{ total_conferences }]] = await db.query('SELECT COUNT(*) as total_conferences FROM conferences');
  const [[{ total_views }]] = await db.query('SELECT COALESCE(SUM(view_count),0) as total_views FROM conferences');
  const [[{ total_registrations }]] = await db.query('SELECT COUNT(*) as total_registrations FROM registrations');
  const [[{ total_income }]] = await db.query('SELECT COALESCE(SUM(amount),0) as total_income FROM orders WHERE status = 1');
  ctx.body = success({ total_users, total_conferences, total_views, total_registrations, total_income });
};

exports.listConferences = async (ctx) => {
  const { page = 1, pageSize = 10, status } = ctx.query;
  const offset = (page - 1) * pageSize;
  let sql = 'SELECT * FROM conferences WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  sql += ' ORDER BY start_time DESC LIMIT ? OFFSET ?';
  const [rows] = await db.query(sql, [...params, parseInt(pageSize), parseInt(offset)]);
  ctx.body = success(rows);
};

exports.createConference = async (ctx) => {
  const fields = ctx.request.body;
  const keys = Object.keys(fields).join(', ');
  const placeholders = Object.keys(fields).map(() => '?').join(', ');
  const vals = Object.values(fields);
  const [result] = await db.query(`INSERT INTO conferences (${keys}) VALUES (${placeholders})`, vals);
  ctx.body = success({ id: result.insertId }, '创建成功');
};

exports.updateConference = async (ctx) => {
  const { id } = ctx.params;
  const fields = ctx.request.body;
  const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
  const vals = Object.values(fields);
  await db.query(`UPDATE conferences SET ${sets} WHERE id = ?`, [...vals, id]);
  ctx.body = success(null, '更新成功');
};

exports.deleteConference = async (ctx) => {
  const { id } = ctx.params;
  await db.query('UPDATE conferences SET status = 4 WHERE id = ?', [id]);
  ctx.body = success(null, '已取消会议');
};

exports.listRegistrations = async (ctx) => {
  const { conference_id, page = 1, pageSize = 10 } = ctx.query;
  const offset = (page - 1) * pageSize;
  let sql = `SELECT r.*, u.name as user_name, u.phone as user_phone, c.title as conference_title
           FROM registrations r
           JOIN users u ON r.user_id = u.id
           JOIN conferences c ON r.conference_id = c.id WHERE 1=1`;
  const params = [];
  if (conference_id) { sql += ' AND r.conference_id = ?'; params.push(conference_id); }
  sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
  const [rows] = await db.query(sql, [...params, parseInt(pageSize), parseInt(offset)]);
  ctx.body = success(rows);
};

exports.auditRegistration = async (ctx) => {
  const { id } = ctx.params;
  const { status } = ctx.request.body;
  await db.query('UPDATE registrations SET status = ? WHERE id = ?', [status, id]);
  ctx.body = success(null, '审核完成');
};

exports.processRefund = async (ctx) => {
  const { id } = ctx.params;
  const { refund_amount } = ctx.request.body;
  await db.query('UPDATE registrations SET refund_status = 2, refund_amount = ? WHERE id = ?', [refund_amount, id]);
  ctx.body = success(null, '退款处理完成');
};

exports.listOrders = async (ctx) => {
  const [rows] = await db.query('SELECT o.*, r.name as registrant_name FROM orders o JOIN registrations r ON o.registration_id = r.id ORDER BY o.created_at DESC LIMIT 100');
  ctx.body = success(rows);
};

exports.financeStats = async (ctx) => {
  const [[{ total }]] = await db.query("SELECT COALESCE(SUM(amount),0) as total FROM orders WHERE status = 1");
  const [by_day] = await db.query("SELECT DATE(pay_time) as day, COALESCE(SUM(amount),0) as amount FROM orders WHERE status = 1 GROUP BY DATE(pay_time) ORDER BY day DESC LIMIT 30");
  ctx.body = success({ total, by_day });
};

exports.listSignIns = async (ctx) => {
  const { conference_id } = ctx.query;
  let sql = 'SELECT s.*, u.name, u.phone FROM sign_ins s JOIN users u ON s.user_id = u.id WHERE 1=1';
  const params = [];
  if (conference_id) { sql += ' AND s.conference_id = ?'; params.push(conference_id); }
  const [rows] = await db.query(sql, params);
  ctx.body = success(rows);
};

exports.generateQrCode = async (ctx) => {
  const { conference_id } = ctx.request.body;
  const qr_url = `https://yourdomain.com/signin?conference_id=${conference_id}`;
  ctx.body = success({ qr_url });
};
