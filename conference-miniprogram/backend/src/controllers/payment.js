const db = require('../config/db');
const { success, error } = require('../utils/response');
const dayjs = require('dayjs');
const { v4: uuidv4 } = require('uuid');

// 创建订单
exports.createOrder = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { registration_id } = ctx.request.body;
  if (!registration_id) return ctx.body = error('缺少报名ID');
  const [regs] = await db.query('SELECT r.*, t.price FROM registrations r LEFT JOIN tickets t ON r.ticket_id = t.id WHERE r.id = ? AND r.user_id = ?', [registration_id, user_id]);
  if (!regs.length) return ctx.body = error('报名记录不存在');
  const reg = regs[0];
  if (reg.status !== 1) return ctx.body = error('报名状态异常');
  const amount = reg.price || 0;
  const order_no = dayjs().format('YYYYMMDDHHmmss') + uuidv4().slice(0, 8);
  const [result] = await db.query('INSERT INTO orders (order_no, registration_id, user_id, amount, status) VALUES (?, ?, ?, ?, 0)', [order_no, registration_id, user_id, amount]);
  ctx.body = success({ order_id: result.insertId, order_no, amount });
};

// 支付（模拟）
exports.pay = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { order_no } = ctx.request.body;
  const [orders] = await db.query('SELECT * FROM orders WHERE order_no = ? AND user_id = ?', [order_no, user_id]);
  if (!orders.length) return ctx.body = error('订单不存在');
  const order = orders[0];
  if (order.status !== 0) return ctx.body = error('订单状态异常');
  await db.query("UPDATE orders SET status = 1, pay_time = datetime('now','localtime'), pay_method = 'mock' WHERE id = ?", [order.id]);
  await db.query('UPDATE registrations SET status = 2 WHERE id = ?', [order.registration_id]);
  ctx.body = success(null, '支付成功');
};

// 支付回调（模拟微信支付回调）
exports.notify = async (ctx) => {
  const { order_no, transaction_id } = ctx.request.body;
  const [orders] = await db.query('SELECT * FROM orders WHERE order_no = ?', [order_no]);
  if (!orders.length) return ctx.body = error('订单不存在');
  const order = orders[0];
  if (order.status !== 0) return ctx.body = success('已处理');
  await db.query("UPDATE orders SET status = 1, pay_time = datetime('now','localtime'), pay_transaction_id = ? WHERE id = ?", [transaction_id, order.id]);
  await db.query('UPDATE registrations SET status = 2 WHERE id = ?', [order.registration_id]);
  ctx.body = success('OK');
};

// 查询订单
exports.queryOrder = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { order_no } = ctx.query;
  const [rows] = await db.query('SELECT * FROM orders WHERE order_no = ? AND user_id = ?', [order_no, user_id]);
  ctx.body = success(rows[0] || null);
};
