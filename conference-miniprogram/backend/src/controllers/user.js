const db = require('../config/db');
const { success, error } = require('../utils/response');

exports.profile = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query('SELECT id, openid, phone, name, company, position, email, avatar, status, created_at FROM users WHERE id = ?', [user_id]);
  ctx.body = success(rows[0] || null);
};

exports.updateProfile = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const fields = ctx.request.body;
  delete fields.id; delete fields.openid; delete fields.password_hash;
  const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
  const vals = Object.values(fields);
  await db.query(`UPDATE users SET ${sets} WHERE id = ?`, [...vals, user_id]);
  ctx.body = success(null, '更新成功');
};

exports.myConferences = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query(
    `SELECT r.*, c.title, c.start_time, c.location, c.cover_image FROM registrations r
     JOIN conferences c ON r.conference_id = c.id WHERE r.user_id = ? ORDER BY r.created_at DESC`,
    [user_id]
  );
  ctx.body = success(rows);
};

exports.myOrders = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [user_id]);
  ctx.body = success(rows);
};
