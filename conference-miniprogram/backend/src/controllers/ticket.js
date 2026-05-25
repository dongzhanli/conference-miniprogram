const db = require('../config/db');
const { success, error } = require('../utils/response');

// 获取某会议的票种列表
exports.list = async (ctx) => {
  const { conferenceId } = ctx.query;
  const [rows] = await db.query('SELECT * FROM tickets WHERE conference_id = ? ORDER BY id', [conferenceId]);
  ctx.body = success(rows);
};

// 添加票种
exports.create = async (ctx) => {
  const { conference_id, name, price, quantity, status } = ctx.request.body;
  const [result] = await db.query(
    'INSERT INTO tickets (conference_id, name, price, quantity, status) VALUES (?, ?, ?, ?, ?)',
    [conference_id, name, price, quantity || -1, status || 1]
  );
  ctx.body = success({ id: result.insertId }, '添加成功');
};

// 更新票种
exports.update = async (ctx) => {
  const { id } = ctx.params;
  const fields = ctx.request.body;
  const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
  const vals = [...Object.values(fields), id];
  await db.query(`UPDATE tickets SET ${sets} WHERE id = ?`, vals);
  ctx.body = success(null, '更新成功');
};

// 删除票种（软删除，status=0）
exports.remove = async (ctx) => {
  const { id } = ctx.params;
  await db.query('UPDATE tickets SET status = 0 WHERE id = ?', [id]);
  ctx.body = success(null, '已删除');
};
