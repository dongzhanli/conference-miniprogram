const db = require('../config/db');
const { success, error } = require('../utils/response');
const dayjs = require('dayjs');

exports.createReg = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { conference_id, ticket_id, name, phone, company, email, invoice_type, invoice_title, invoice_email, accommodation, special_needs } = ctx.request.body;
  if (!conference_id) return ctx.body = error('缺少会议ID');
  const [existing] = await db.query('SELECT id FROM registrations WHERE user_id = ? AND conference_id = ?', [user_id, conference_id]);
  if (existing.length) return ctx.body = error('您已报名此会议');
  const [result] = await db.query(
    `INSERT INTO registrations (user_id, conference_id, ticket_id, name, phone, company, email, invoice_type, invoice_title, invoice_email, accommodation, special_needs, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [user_id, conference_id, ticket_id, name, phone, company, email, invoice_type || 0, invoice_title, invoice_email, accommodation || 0, special_needs]
  );
  ctx.body = success({ registration_id: result.insertId }, '报名成功，请缴费');
};

exports.listMy = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query(
    `SELECT r.*, c.title as conference_title, c.start_time, c.location, t.name as ticket_name, t.price
     FROM registrations r
     JOIN conferences c ON r.conference_id = c.id
     LEFT JOIN tickets t ON r.ticket_id = t.id
     WHERE r.user_id = ? ORDER BY r.created_at DESC`,
    [user_id]
  );
  ctx.body = success(rows);
};

exports.detail = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { id } = ctx.params;
  const [rows] = await db.query('SELECT * FROM registrations WHERE id = ? AND user_id = ?', [id, user_id]);
  if (!rows.length) return ctx.body = error('报名记录不存在');
  ctx.body = success(rows[0]);
};

exports.cancel = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { id } = ctx.params;
  await db.query('UPDATE registrations SET status = 3 WHERE id = ? AND user_id = ? AND status = 1', [id, user_id]);
  ctx.body = success(null, '已取消报名');
};

exports.refund = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { id } = ctx.params;
  const [rows] = await db.query('SELECT * FROM registrations WHERE id = ? AND user_id = ?', [id, user_id]);
  if (!rows.length) return ctx.body = error('报名记录不存在');
  if (rows[0].status !== 2) return ctx.body = error('只有已缴费的报名才能退款');
  await db.query('UPDATE registrations SET refund_status = 1 WHERE id = ?', [id]);
  ctx.body = success(null, '退款申请已提交');
};
