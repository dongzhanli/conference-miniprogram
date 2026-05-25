#!/usr/bin/env python3
"""
行业会议报名缴费小程序 - 项目文件批量生成脚本
运行后自动生成所有后端、小程序端、管理后台文件
"""
import os
import stat

BASE = r"C:\Users\董战利\.qclaw\workspace-agent-250aa1e0\conference-miniprogram"

# ========== 文件内容定义 ==========

files = {}

# -------- 后端配置文件 --------
files[r"backend\src\config\db.js"] = """const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'conference_db',
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

module.exports = pool;
"""

files[r"backend\src\config\redis.js"] = """const redis = require('redis');

let client = null;

async function getRedisClient() {
  if (client && client.isOpen) return client;
  client = redis.createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
    },
    password: process.env.REDIS_PASSWORD || undefined,
  });
  client.on('error', (err) => console.error('Redis Error:', err));
  await client.connect();
  return client;
}

async function closeRedis() {
  if (client) await client.quit();
}

module.exports = { getRedisClient, closeRedis };
"""

# -------- 工具函数 --------
files[r"backend\src\utils\jwt.js"] = """const jwt = require('jsonwebtoken');
const secret = process.env.JWT_SECRET || 'dev_secret';
const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

function sign(payload) {
  return jwt.sign(payload, secret, { expiresIn });
}

function verify(token) {
  try { return jwt.verify(token, secret); } catch { return null; }
}

module.exports = { sign, verify };
"""

files[r"backend\src\utils\response.js"] = """module.exports = {
  success: (data = null, message = 'success') => ({ code: 0, message, data }),
  error: (message = 'error', code = -1, data = null) => ({ code, message, data }),
};
"""

# -------- 中间件 --------
files[r"backend\src\middlewares\auth.js"] = """const { verify } = require('../utils/jwt');

async function authMiddleware(ctx, next) {
  const token = ctx.header.authorization?.replace('Bearer ', '');
  if (!token) { ctx.status = 401; ctx.body = { code: -1, message: '请先登录', data: null }; return; }
  const payload = verify(token);
  if (!payload) { ctx.status = 401; ctx.body = { code: -1, message: '登录已过期', data: null }; return; }
  ctx.state.user = payload;
  await next();
}

async function adminAuth(ctx, next) {
  await authMiddleware(ctx, next);
  if (ctx.state.user && ctx.state.user.role !== 'admin' && ctx.state.user.role !== 'superadmin') {
    ctx.status = 403; ctx.body = { code: -1, message: '无权限', data: null }; return;
  }
  await next();
}

module.exports = { authMiddleware, adminAuth };
"""

# -------- 路由 --------
files[r"backend\src\routes\auth.js"] = """const Router = require('koa-router');
const { register, login, wxLogin, sendCode, verifyCode } = require('../controllers/auth');

const router = new Router({ prefix: '/auth' });
router.post('/register', register);
router.post('/login', login);
router.post('/wx-login', wxLogin);
router.post('/send-code', sendCode);
router.post('/verify-code', verifyCode);

module.exports = router;
"""

files[r"backend\src\routes\conference.js"] = """const Router = require('koa-router');
const { authMiddleware } = require('../middlewares/auth');
const { list, detail, create, update, remove } = require('../controllers/conference');

const router = new Router({ prefix: '/conferences' });
router.get('/', list);
router.get('/:id', detail);
router.post('/', authMiddleware, create);
router.put('/:id', authMiddleware, update);
router.delete('/:id', authMiddleware, remove);

module.exports = router;
"""

files[r"backend\src\routes\registration.js"] = """const Router = require('koa-router');
const { authMiddleware } = require('../middlewares/auth');
const { createReg, listMy, detail, cancel, refund } = require('../controllers/registration');

const router = new Router({ prefix: '/registrations' });
router.post('/', authMiddleware, createReg);
router.get('/my', authMiddleware, listMy);
router.get('/:id', authMiddleware, detail);
router.post('/:id/cancel', authMiddleware, cancel);
router.post('/:id/refund', authMiddleware, refund);

module.exports = router;
"""

files[r"backend\src\routes\payment.js"] = """const Router = require('koa-router');
const { authMiddleware } = require('../middlewares/auth');
const { createOrder, payCallback, queryOrder, refundOrder } = require('../controllers/payment');

const router = new Router({ prefix: '/pay' });
router.post('/create', authMiddleware, createOrder);
router.post('/notify', payCallback);  // 微信回调不需要鉴权
router.get('/query/:orderNo', authMiddleware, queryOrder);
router.post('/refund', authMiddleware, refundOrder);

module.exports = router;
"""

files[r"backend\src\routes\user.js"] = """const Router = require('koa-router');
const { authMiddleware } = require('../middlewares/auth');
const { profile, updateProfile, myConferences, myOrders } = require('../controllers/user');

const router = new Router({ prefix: '/user' });
router.get('/profile', authMiddleware, profile);
router.put('/profile', authMiddleware, updateProfile);
router.get('/conferences', authMiddleware, myConferences);
router.get('/orders', authMiddleware, myOrders);

module.exports = router;
"""

files[r"backend\src\routes\admin.js"] = """const Router = require('koa-router');
const { adminAuth } = require('../middlewares/auth');
const adminCtrl = require('../controllers/admin');

const router = new Router({ prefix: '/admin' });
// 会议管理
router.post('/conferences', adminAuth, adminCtrl.createConference);
router.put('/conferences/:id', adminAuth, adminCtrl.updateConference);
router.delete('/conferences/:id', adminAuth, adminCtrl.deleteConference);
router.get('/conferences', adminAuth, adminCtrl.listConferences);
// 报名管理
router.get('/registrations', adminAuth, adminCtrl.listRegistrations);
router.put('/registrations/:id/audit', adminAuth, adminCtrl.auditRegistration);
router.put('/registrations/:id/refund', adminAuth, adminCtrl.processRefund);
// 财务管理
router.get('/orders', adminAuth, adminCtrl.listOrders);
router.get('/finance/stats', adminAuth, adminCtrl.financeStats);
// 签到管理
router.get('/sign-ins', adminAuth, adminCtrl.listSignIns);
router.post('/sign-ins/qrcode', adminAuth, adminCtrl.generateQrCode);
// 数据面板
router.get('/dashboard', adminAuth, adminCtrl.dashboard);

module.exports = router;
"""

# -------- 控制器（核心业务） --------
files[r"backend\src\controllers\auth.js"] = """const db = require('../config/db');
const bcrypt = require('bcryptjs');
const { sign } = require('../utils/jwt');
const { success, error } = require('../utils/response');

// 手机号+验证码登录（简化版，实际需接入短信服务）
exports.login = async (ctx) => {
  const { phone, code } = ctx.request.body;
  if (!phone) return ctx.body = error('请输入手机号');
  // TODO: 验证验证码
  const [rows] = await db.query('SELECT * FROM users WHERE phone = ?', [phone]);
  let user = rows[0];
  if (!user) {
    const [result] = await db.query('INSERT INTO users (phone, name) VALUES (?, ?)', [phone, '用户' + phone.slice(-4)]);
    user = { id: result.insertId, phone };
  }
  const token = sign({ user_id: user.id, phone: user.phone, role: 'user' });
  ctx.body = success({ token, user });
};

// 微信小程序登录
exports.wxLogin = async (ctx) => {
  const { code } = ctx.request.body;
  if (!code) return ctx.body = error('缺少code');
  // TODO: 调用微信API获取openid
  const wxResponse = { data: { openid: 'mock_openid_' + Date.now() } };
  const openid = wxResponse.data.openid;
  const [rows] = await db.query('SELECT * FROM users WHERE openid = ?', [openid]);
  let user = rows[0];
  if (!user) {
    const [result] = await db.query('INSERT INTO users (openid, name) VALUES (?, ?)', [openid, '微信用户']);
    user = { id: result.insertId, openid };
  }
  const token = sign({ user_id: user.id, openid, role: 'user' });
  ctx.body = success({ token, user });
};

exports.register = async (ctx) => {
  const { phone, password, name } = ctx.request.body;
  if (!phone || !password) return ctx.body = error('手机号和密码必填');
  const hash = bcrypt.hashSync(password, 10);
  try {
    const [result] = await db.query('INSERT INTO users (phone, password_hash, name) VALUES (?, ?, ?)', [phone, hash, name]);
    ctx.body = success({ id: result.insertId }, '注册成功');
  } catch (e) {
    ctx.body = error('手机号已注册');
  }
};

exports.sendCode = async (ctx) => {
  // TODO: 接入短信服务
  ctx.body = success(null, '验证码已发送');
};

exports.verifyCode = async (ctx) => {
  ctx.body = success(null, '验证成功');
};
"""

files[r"backend\src\controllers\conference.js"] = """const db = require('../config/db');
const { success, error } = require('../utils/response');

exports.list = async (ctx) => {
  const { status, keyword, page = 1, pageSize = 10 } = ctx.query;
  const offset = (page - 1) * pageSize;
  let sql = 'SELECT * FROM conferences WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (keyword) { sql += ' AND title LIKE ?'; params.push('%' + keyword + '%'); }
  sql += ' ORDER BY start_time DESC LIMIT ? OFFSET ?';
  const [rows] = await db.query(sql, [...params, parseInt(pageSize), parseInt(offset)]);
  ctx.body = success(rows);
};

exports.detail = async (ctx) => {
  const { id } = ctx.params;
  const [rows] = await db.query('SELECT * FROM conferences WHERE id = ?', [id]);
  if (!rows.length) return ctx.body = error('会议不存在');
  const [tickets] = await db.query('SELECT * FROM tickets WHERE conference_id = ? AND status = 1', [id]);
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
  const sets = Object.keys(fields).map(k => \`\${k} = ?\`).join(', ');
  const vals = Object.values(fields);
  await db.query(\`UPDATE conferences SET \${sets}, updated_at = NOW() WHERE id = ?\`, [...vals, id]);
  ctx.body = success(null, '更新成功');
};

exports.remove = async (ctx) => {
  const { id } = ctx.params;
  await db.query('UPDATE conferences SET status = 4 WHERE id = ?', [id]);
  ctx.body = success(null, '已取消');
};
"""

files[r"backend\src\controllers\registration.js"] = """const db = require('../config/db');
const { success, error } = require('../utils/response');
const dayjs = require('dayjs');

exports.createReg = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { conference_id, ticket_id, name, phone, company, email, invoice_type, invoice_title, invoice_email, accomodation, special_needs } = ctx.request.body;
  if (!conference_id) return ctx.body = error('缺少会议ID');
  // 检查是否已报名
  const [existing] = await db.query('SELECT id FROM registrations WHERE user_id = ? AND conference_id = ?', [user_id, conference_id]);
  if (existing.length) return ctx.body = error('您已报名此会议');
  const [result] = await db.query(
    \`INSERT INTO registrations (user_id, conference_id, ticket_id, name, phone, company, email, invoice_type, invoice_title, invoice_email, accomodation, special_needs, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)\`,
    [user_id, conference_id, ticket_id, name, phone, company, email, invoice_type || 0, invoice_title, invoice_email, accomodation || 0, special_needs]
  );
  ctx.body = success({ registration_id: result.insertId }, '报名成功，请缴费');
};

exports.listMy = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query(
    \`SELECT r.*, c.title as conference_title, c.start_time, c.location, t.name as ticket_name, t.price
     FROM registrations r
     JOIN conferences c ON r.conference_id = c.id
     LEFT JOIN tickets t ON r.ticket_id = t.id
     WHERE r.user_id = ? ORDER BY r.created_at DESC\`,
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
"""

files[r"backend\src\controllers\payment.js"] = """const db = require('../config/db');
const { success, error } = require('../utils/response');
const dayjs = require('dayjs');
const { v4: uuidv4 } = require('uuid');

exports.createOrder = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const { registration_id } = ctx.request.body;
  if (!registration_id) return ctx.body = error('缺少报名ID');
  const [regs] = await db.query('SELECT r.*, t.price FROM registrations r LEFT JOIN tickets t ON r.ticket_id = t.id WHERE r.id = ? AND r.user_id = ?', [registration_id, user_id]);
  if (!regs.length) return ctx.body = error('报名记录不存在');
  const reg = regs[0];
  if (reg.status === 2) return ctx.body = error('已缴费，无需重复支付');
  const order_no = 'ORD' + dayjs().format('YYYYMMDDHHmmss') + Math.random().toString().slice(2, 8);
  const amount = reg.price || 0;
  const expire_time = dayjs().add(30, 'minute').toDate();
  const [result] = await db.query(
    'INSERT INTO orders (order_no, registration_id, user_id, amount, status, expire_time) VALUES (?, ?, ?, ?, 0, ?)',
    [order_no, registration_id, user_id, amount, expire_time]
  );
  // TODO: 调用微信支付统一下单API
  ctx.body = success({ order_no, amount, expire_time, payment_params: {} }, '订单创建成功，请支付');
};

exports.payCallback = async (ctx) => {
  // TODO: 验证微信支付回调签名，更新订单状态
  const { order_no, transaction_id } = ctx.request.body;
  await db.query('UPDATE orders SET status = 1, pay_time = NOW(), pay_transaction_id = ? WHERE order_no = ?', [transaction_id, order_no]);
  const [orders] = await db.query('SELECT registration_id FROM orders WHERE order_no = ?', [order_no]);
  if (orders.length) {
    await db.query('UPDATE registrations SET status = 2 WHERE id = ?', [orders[0].registration_id]);
  }
  ctx.body = { code: 'SUCCESS', message: '成功' };
};

exports.queryOrder = async (ctx) => {
  const { orderNo } = ctx.params;
  const [rows] = await db.query('SELECT * FROM orders WHERE order_no = ?', [orderNo]);
  if (!rows.length) return ctx.body = error('订单不存在');
  ctx.body = success(rows[0]);
};

exports.refundOrder = async (ctx) => {
  const { order_no } = ctx.request.body;
  // TODO: 调用微信退款API
  await db.query('UPDATE orders SET status = 3 WHERE order_no = ?', [order_no]);
  ctx.body = success(null, '退款成功');
};
"""

files[r"backend\src\controllers\user.js"] = """const db = require('../config/db');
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
  const sets = Object.keys(fields).map(k => \`\${k} = ?\`).join(', ');
  const vals = Object.values(fields);
  await db.query(\`UPDATE users SET \${sets}, updated_at = NOW() WHERE id = ?\`, [...vals, user_id]);
  ctx.body = success(null, '更新成功');
};

exports.myConferences = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query(
    \`SELECT r.*, c.title, c.start_time, c.location, c.cover_image FROM registrations r
     JOIN conferences c ON r.conference_id = c.id WHERE r.user_id = ? ORDER BY r.created_at DESC\`,
    [user_id]
  );
  ctx.body = success(rows);
};

exports.myOrders = async (ctx) => {
  const user_id = ctx.state.user.user_id;
  const [rows] = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [user_id]);
  ctx.body = success(rows);
};
"""

files[r"backend\src\controllers\admin.js"] = """const db = require('../config/db');
const { success, error } = require('../utils/response');

exports.dashboard = async (ctx) => {
  const [[{ total_users }]] = await db.query('SELECT COUNT(*) as total_users FROM users');
  const [[{ total_conferences }]] = await db.query('SELECT COUNT(*) as total_conferences FROM conferences');
  const [[{ total_registrations }]] = await db.query('SELECT COUNT(*) as total_registrations FROM registrations');
  const [[{ total_income }]] = await db.query('SELECT COALESCE(SUM(amount),0) as total_income FROM orders WHERE status = 1');
  ctx.body = success({ total_users, total_conferences, total_registrations, total_income });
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
  const [result] = await db.query(\`INSERT INTO conferences (\${keys}) VALUES (\${placeholders})\`, vals);
  ctx.body = success({ id: result.insertId }, '创建成功');
};

exports.updateConference = async (ctx) => {
  const { id } = ctx.params;
  const fields = ctx.request.body;
  const sets = Object.keys(fields).map(k => \`\${k} = ?\`).join(', ');
  const vals = Object.values(fields);
  await db.query(\`UPDATE conferences SET \${sets}, updated_at = NOW() WHERE id = ?\`, [...vals, id]);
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
  let sql = \`SELECT r.*, u.name as user_name, u.phone as user_phone, c.title as conference_title
           FROM registrations r
           JOIN users u ON r.user_id = u.id
           JOIN conferences c ON r.conference_id = c.id WHERE 1=1\`;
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
  const qr_url = \`https://yourdomain.com/signin?conference_id=\${conference_id}\`;
  // TODO: 生成二维码图片，返回URL
  ctx.body = success({ qr_url });
};
"""

# -------- 小程序端文件 --------
files[r"miniprogram\app.js"] = """App({
  globalData: {
    userInfo: null,
    baseURL: 'https://yourdomain.com/api',
    token: null
  },
  onLaunch() {
    const token = wx.getStorageSync('token');
    if (token) this.globalData.token = token;
  }
});
"""

files[r"miniprogram\app.json"] = """{
  "pages": [
    "pages/index/index",
    "pages/conference/detail/detail",
    "pages/register/register",
    "pages/pay/pay",
    "pages/my/my",
    "pages/my/registrations/registrations",
    "pages/my/orders/orders",
    "pages/signin/signin"
  ],
  "window": {
    "navigationBarTitleText": "会议报名",
    "navigationBarBackgroundColor": "#1890ff",
    "navigationBarTextStyle": "white"
  },
  "tabBar": {
    "list": [
      { "pagePath": "pages/index/index", "text": "会议" },
      { "pagePath": "pages/my/my", "text": "我的" }
    ]
  }
}
"""

files[r"miniprogram\utils\request.js"] = """const app = getApp();
const baseURL = app.globalData.baseURL;

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: baseURL + url,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (app.globalData.token || '')
      },
      success(res) {
        if (res.data.code === 0) resolve(res.data);
        else reject(res.data.message);
      },
      fail(err) { reject('网络错误'); }
    });
  });
}

module.exports = {
  get: (url) => request(url, 'GET'),
  post: (url, data) => request(url, 'POST', data),
  put: (url, data) => request(url, 'PUT', data),
  del: (url) => request(url, 'DELETE')
};
"""

files[r"miniprogram\pages\index\index.js"] = """const req = require('../../utils/request');
Page({
  data: { conferences: [], status: '' },
  onLoad() { this.load(); },
  async load() {
    const res = await req.get('/conferences').catch(() => ({ data: [] }));
    this.setData({ conferences: res.data || [] });
  },
  goDetail(e) {
    wx.navigateTo({ url: '/pages/conference/detail/detail?id=' + e.currentTarget.dataset.id });
  }
});
"""

files[r"miniprogram\pages\index\index.wxml"] = """<view class="container">
  <view class="header">会议列表</view>
  <view wx:for="{{conferences}}" wx:key="id" class="card" bindtap="goDetail" data-id="{{item.id}}">
    <image wx:if="{{item.cover_image}}" src="{{item.cover_image}}" class="cover"/>
    <view class="info">
      <view class="title">{{item.title}}</view>
      <view class="meta">{{item.start_time}} | {{item.location}}</view>
    </view>
  </view>
  <view wx:if="{{!conferences.length}}" class="empty">暂无会议</view>
</view>
"""

files[r"miniprogram\pages\my\my.js"] = """const req = require('../../utils/request');
Page({
  data: { user: null },
  onLoad() { this.loadUser(); },
  onShow() { this.loadUser(); },
  async loadUser() {
    const res = await req.get('/user/profile').catch(() => null);
    this.setData({ user: res?.data || null });
  },
  goLogin() { wx.navigateTo({ url: '/pages/login/login' }); },
  goRegistrations() { wx.navigateTo({ url: '/pages/my/registrations/registrations' }); },
  goOrders() { wx.navigateTo({ url: '/pages/my/orders/orders' }); }
});
"""

# -------- 小程序端文件（补充） --------
files[r"miniprogram\pages\conference\detail\detail.js"] = """const req = require('../../utils/request');
Page({
  data: { conference: null, tickets: [], selectedTicket: null },
  onLoad(opts) {
    if (opts.id) this.loadDetail(opts.id);
  },
  async loadDetail(id) {
    const res = await req.get(`/conferences/${id}`).catch(() => null);
    if (res && res.data) this.setData({ conference: res.data, tickets: res.data.tickets || [] });
  },
  selectTicket(e) {
    this.setData({ selectedTicket: e.currentTarget.dataset.tid });
  },
  async doRegister() {
    const { conference, selectedTicket } = this.data;
    if (!selectedTicket) return wx.showToast({ title: '请选择票种', icon: 'none' });
    const res = await req.post('/registrations', { conference_id: conference.id, ticket_id: selectedTicket }).catch(err => null);
    if (res && res.data) wx.navigateTo({ url: '/pages/pay/pay?registration_id=' + res.data.registration_id });
  }
});
"""

files[r"miniprogram\pages\conference\detail\detail.wxml"] = """<view class="container">
  <view class="hero" wx:if="{{conference.cover_image}}"><image src="{{conference.cover_image}}" mode="aspectFill"/></view>
  <view class="info">
    <view class="title">{{conference.title}}</view>
    <view class="meta">{{conference.start_time}} - {{conference.end_time}}</view>
    <view class="location">{{conference.location}}</view>
    <view class="desc">{{conference.description}}</view>
  </view>
  <view class="tickets">
    <view class="section-title">票种选择</view>
    <view wx:for="{{tickets}}" wx:key="id" class="ticket-card {{selectedTicket==item.id?'active':''}}" bindtap="selectTicket" data-tid="{{item.id}}">
      <view class="ticket-name">{{item.name}}</view>
      <view class="ticket-price">¥{{item.price}}</view>
      <view class="ticket-desc">{{item.description}}</view>
    </view>
  </view>
  <view class="bottom-bar"><button type="primary" bindtap="doRegister">立即报名</button></view>
</view>
"""

files[r"miniprogram\pages\conference\detail\detail.wxss"] = """.hero image{width:100%;height:300rpx;}
.info{padding:30rpx;}
.title{font-size:36rpx;font-weight:bold;}
.meta{color:#666;margin:10rpx 0;}
.location{color:#1890ff;}
.desc{margin-top:20rpx;color:#333;line-height:1.6;}
.tickets{padding:20rpx;}
.section-title{font-size:32rpx;font-weight:bold;margin-bottom:20rpx;}
.ticket-card{padding:20rpx;border:2rpx solid #eee;margin-bottom:20rpx;border-radius:8rpx;}
.ticket-card.active{border-color:#1890ff;background:#e6f7ff;}
.ticket-name{font-size:30rpx;font-weight:bold;}
.ticket-price{color:#f5222d;font-size:32rpx;margin:10rpx 0;}
.ticket-desc{color:#666;font-size:26rpx;}
.bottom-bar{position:fixed;bottom:0;left:0;right:0;padding:20rpx;background:#fff;border-top:1rpx solid #eee;}
"""

files[r"miniprogram\pages\register\register.js"] = """const req = require('../../utils/request');
Page({
  data: { conference_id: '', name: '', phone: '', company: '', email: '', special_needs: '' },
  onLoad(opts) { if (opts.conference_id) this.setData({ conference_id: opts.conference_id }); },
  inputChange(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  async submit() {
    const { conference_id, name, phone } = this.data;
    if (!name || !phone) return wx.showToast({ title: '请填写姓名和手机号', icon: 'none' });
    const res = await req.post('/registrations', { conference_id, name, phone, company: this.data.company, email: this.data.email, special_needs: this.data.special_needs }).catch(err => null);
    if (res && res.data) wx.navigateTo({ url: '/pages/pay/pay?registration_id=' + res.data.registration_id });
  }
});
"""

files[r"miniprogram\pages\register\register.wxml"] = """<view class="container">
  <view class="form">
    <view class="form-item"><label>姓名*</label><input placeholder="请输入姓名" data-field="name" bindinput="inputChange"/></view>
    <view class="form-item"><label>手机号*</label><input placeholder="请输入手机号" data-field="phone" bindinput="inputChange" type="number"/></view>
    <view class="form-item"><label>公司</label><input placeholder="请输入公司名称" data-field="company" bindinput="inputChange"/></view>
    <view class="form-item"><label>邮箱</label><input placeholder="请输入邮箱" data-field="email" bindinput="inputChange" type="email"/></view>
    <view class="form-item"><label>特殊需求</label><textarea placeholder="如有特殊需求请在此说明" data-field="special_needs" bindinput="inputChange"/></view>
  </view>
  <button type="primary" bindtap="submit">提交报名</button>
</view>
"""

files[r"miniprogram\pages\register\register.wxss"] = """.form{padding:30rpx;}
.form-item{margin-bottom:30rpx;}
.form-item label{display:block;margin-bottom:10rpx;color:#333;font-weight:bold;}
.form-item input,.form-item textarea{border:1rpx solid #ddd;padding:15rpx;border-radius:8rpx;width:100%;box-sizing:border-box;}
button{margin:40rpx 30rpx;}
"""

files[r"miniprogram\pages\pay\pay.js"] = """const req = require('../../utils/request');
Page({
  data: { registration_id: '', order: null, countdown: 30 * 60 },
  onLoad(opts) {
    if (opts.registration_id) {
      this.setData({ registration_id: opts.registration_id });
      this.createOrder();
    }
  },
  async createOrder() {
    const res = await req.post('/pay/create', { registration_id: this.data.registration_id }).catch(() => null);
    if (res && res.data) {
      this.setData({ order: res.data });
      this.startCountdown();
    }
  },
  startCountdown() {
    const timer = setInterval(() => {
      let c = this.data.countdown - 1;
      if (c <= 0) { clearInterval(timer); wx.redirectTo({ url: '/pages/my/registrations/registrations' }); }
      this.setData({ countdown: c });
    }, 1000);
  },
  async payNow() {
    // TODO: 调用微信支付
    wx.showToast({ title: '支付功能待接入', icon: 'none' });
  },
  formatTime(s) {
    const m = Math.floor(s / 60); const sec = s % 60;
    return `${m}分${sec}秒`;
  }
});
"""

files[r"miniprogram\pages\pay\pay.wxml"] = """<view class="container">
  <view wx:if="{{order}}" class="pay-panel">
    <view class="amount">¥{{order.amount}}</view>
    <view class="countdown">支付剩余时间：{{countdown}}秒</view>
    <button type="primary" bindtap="payNow">立即支付</button>
  </view>
  <view wx:else class="loading">订单创建中...</view>
</view>
"""

files[r"miniprogram\pages\pay\pay.wxss"] = """.pay-panel{padding:60rpx;text-align:center;}
.amount{font-size:60rpx;color:#f5222d;font-weight:bold;margin-bottom:30rpx;}
.countdown{color:#666;margin-bottom:50rpx;}
.loading{padding:100rpx;text-align:center;color:#999;}
"""

files[r"miniprogram\pages\my\my.wxml"] = """<view class="container">
  <view class="user-info" wx:if="{{user}}">
    <view class="name">{{user.name || '未设置昵称'}}</view>
    <view class="phone">{{user.phone || ''}}</view>
  </view>
  <view class="user-info" wx:else bindtap="goLogin">
    <view class="name">点击登录</view>
  </view>
  <view class="menu">
    <view class="menu-item" bindtap="goRegistrations"><text>我的报名</text><text class="arrow">></text></view>
    <view class="menu-item" bindtap="goOrders"><text>我的订单</text><text class="arrow">></text></view>
  </view>
</view>
"""

files[r"miniprogram\pages\my\my.wxss"] = """.user-info{padding:40rpx;background:#1890ff;color:#fff;}
.name{font-size:36rpx;font-weight:bold;}
.phone{margin-top:10rpx;opacity:0.8;}
.menu{margin-top:20rpx;}
.menu-item{display:flex;justify-content:space-between;padding:30rpx;background:#fff;border-bottom:1rpx solid #eee;}
.arrow{color:#999;}
"""

files[r"miniprogram\pages\my\registrations\registrations.js"] = """const req = require('../../../utils/request');
Page({
  data: { list: [] },
  onShow() { this.load(); },
  async load() {
    const res = await req.get('/registrations/my').catch(() => null);
    this.setData({ list: res?.data || [] });
  }
});
"""

files[r"miniprogram\pages\my\registrations\registrations.wxml"] = """<view class="container">
  <view wx:for="{{list}}" wx:key="id" class="card">
    <view class="title">{{item.conference_title}}</view>
    <view class="meta">状态：{{item.status==1?'待支付':item.status==2?'已支付':'已取消'}}</view>
  </view>
  <view wx:if="{{!list.length}}" class="empty">暂无报名记录</view>
</view>
"""

files[r"miniprogram\pages\my\orders\orders.js"] = """const req = require('../../../utils/request');
Page({
  data: { list: [] },
  onShow() { this.load(); },
  async load() {
    const res = await req.get('/user/orders').catch(() => null);
    this.setData({ list: res?.data || [] });
  }
});
"""

files[r"miniprogram\pages\my\orders\orders.wxml"] = """<view class="container">
  <view wx:for="{{list}}" wx:key="id" class="card">
    <view class="order-no">订单号：{{item.order_no}}</view>
    <view class="amount">¥{{item.amount}}</view>
    <view class="status">{{item.status==0?'待支付':item.status==1?'已支付':'已关闭'}}</view>
  </view>
  <view wx:if="{{!list.length}}" class="empty">暂无订单</view>
</view>
"""

files[r"miniprogram\pages\signin\signin.js"] = """Page({
  data: { conference_id: '', signin_success: false },
  onLoad(opts) { if (opts.conference_id) this.setData({ conference_id: opts.conference_id }); },
  async doSignIn() {
    // TODO: 调用签到接口
    this.setData({ signin_success: true });
  }
});
"""

files[r"miniprogram\pages\signin\signin.wxml"] = """<view class="container">
  <view wx:if="{{signin_success}}" class="success">签到成功！</view>
  <view wx:else>
    <button type="primary" bindtap="doSignIn">点击签到</button>
  </view>
</view>
"""

# -------- 管理后台核心文件 --------
files[r"admin\package.json"] = """{
  "name": "conference-admin",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.3.0",
    "element-plus": "^2.9.0",
    "axios": "^1.7.0",
    "dayjs": "^1.11.13",
    "pinia": "^2.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.1.0",
    "vite": "^5.4.0"
  }
}
"""

files[r"admin\src\main.js"] = """import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import App from './App.vue';
import router from './router';
import axios from 'axios';

axios.defaults.baseURL = '/api';
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

const app = createApp(App);
app.use(ElementPlus);
app.use(router);
app.mount('#app');
"""

files[r"admin\src\router\index.js"] = """import { createRouter, createWebHistory } from 'vue-router';
import Login from '../views/Login.vue';
import Dashboard from '../views/Dashboard.vue';
import ConferenceList from '../views/ConferenceList.vue';
import RegistrationList from '../views/RegistrationList.vue';
import Finance from '../views/Finance.vue';

const routes = [
  { path: '/login', component: Login },
  { path: '/', redirect: '/dashboard' },
  { path: '/dashboard', component: Dashboard },
  { path: '/conferences', component: ConferenceList },
  { path: '/registrations', component: RegistrationList },
  { path: '/finance', component: Finance },
];

export default createRouter({ history: createWebHistory(), routes });
"""

files[r"admin\src\views\Dashboard.vue"] = """<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6"><el-card>用户数：{{ stats.total_users }}</el-card></el-col>
      <el-col :span="6"><el-card>会议数：{{ stats.total_conferences }}</el-card></el-col>
      <el-col :span="6"><el-card>报名数：{{ stats.total_registrations }}</el-card></el-col>
      <el-col :span="6"><el-card>总收入：¥{{ stats.total_income }}</el-card></el-col>
    </el-row>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const stats = ref({});
onMounted(async () => {
  const { data } = await axios.get('/admin/dashboard');
  stats.value = data.data || {};
});
</script>
"""

files[r"admin\vite.config.js"] = """import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } }
  }
});
"""

# -------- 管理后台缺失文件 --------
files[r"admin\src\App.vue"] = """<template>
  <div id="app">
    <router-view/>
  </div>
</template>
<script setup>
</script>
<style>
#app { font-family: Helvetica, Arial, sans-serif; }
</style>
"""

files[r"admin\src\views\Login.vue"] = """<template>
  <div class="login-container">
    <el-card class="login-card">
      <h2>管理后台登录</h2>
      <el-form :model="form" @submit.prevent="doLogin">
        <el-form-item><el-input v-model="form.username" placeholder="用户名"/></el-form-item>
        <el-form-item><el-input v-model="form.password" type="password" placeholder="密码"/></el-form-item>
        <el-button type="primary" native-type="submit" style="width:100%">登录</el-button>
      </el-form>
    </el-card>
  </div>
</template>
<script setup>
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { ElMessage } from 'element-plus';
const router = useRouter();
const form = reactive({ username: '', password: '' });
const doLogin = async () => {
  const { data } = await axios.post('/api/admin/login', form);
  if (data.code === 0) {
    localStorage.setItem('admin_token', data.data.token);
    router.push('/dashboard');
  } else ElMessage.error(data.message);
};
</script>
<style scoped>
.login-container{height:100vh;display:flex;align-items:center;justify-content:center;background:#f0f2f5;}
.login-card{width:400px;padding:30px;}
h2{text-align:center;margin-bottom:30px;}
</style>
"""

files[r"admin\src\views\ConferenceList.vue"] = """<template>
  <div class="page">
    <el-button type="primary" @click="showDlg=true">新建会议</el-button>
    <el-table :data="list" style="margin-top:20px">
      <el-table-column prop="id" label="ID" width="60"/>
      <el-table-column prop="title" label="标题"/>
      <el-table-column prop="start_time" label="开始时间"/>
      <el-table-column prop="status" label="状态"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const list = ref([]);
const showDlg = ref(false);
onMounted(async () => { const { data } = await axios.get('/api/admin/conferences'); list.value = data.data || []; });
</script>
"""

files[r"admin\src\views\RegistrationList.vue"] = """<template>
  <div class="page">
    <h2>报名管理</h2>
    <el-table :data="list" style="margin-top:20px">
      <el-table-column prop="id" label="ID" width="60"/>
      <el-table-column prop="user_name" label="姓名"/>
      <el-table-column prop="conference_title" label="会议"/>
      <el-table-column prop="status" label="状态"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const list = ref([]);
onMounted(async () => { const { data } = await axios.get('/api/admin/registrations'); list.value = data.data || []; });
</script>
"""

files[r"admin\src\views\Finance.vue"] = """<template>
  <div class="page">
    <h2>财务统计</h2>
    <el-card>总收入：¥{{ stats.total || 0 }}</el-card>
    <el-table :data="stats.by_day" style="margin-top:20px">
      <el-table-column prop="day" label="日期"/>
      <el-table-column prop="amount" label="金额"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
const stats = ref({});
onMounted(async () => { const { data } = await axios.get('/api/admin/finance/stats'); stats.value = data.data || {}; });
</script>
"""

# -------- 后端入口文件 --------
files[r"backend\src\app.js"] = """const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const cors = require('koa2-cors');
const logger = require('koa-logger');
const static = require('koa-static');
const path = require('path');

const app = new Koa();
app.use(cors());
app.use(bodyParser());
app.use(logger());
app.use(static(path.join(__dirname, '../uploads')));

const authRouter = require('./routes/auth');
const conferenceRouter = require('./routes/conference');
const registrationRouter = require('./routes/registration');
const paymentRouter = require('./routes/payment');
const userRouter = require('./routes/user');
const adminRouter = require('./routes/admin');

app.use(authRouter.routes());
app.use(conferenceRouter.routes());
app.use(registrationRouter.routes());
app.use(paymentRouter.routes());
app.use(userRouter.routes());
app.use(adminRouter.routes());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Backend running on port ' + PORT));
"""

# ========== 写入文件系统 ==========
print(f'目标目录: {BASE}')
print(f'待创建文件数: {len(files)}')

count = 0
for rel_path, content in files.items():
    full_path = os.path.join(BASE, rel_path)
    dir_name = os.path.dirname(full_path)
    os.makedirs(dir_name, exist_ok=True)
    # 写入UTF-8无BOM（代码文件标准）
    with open(full_path, 'w', encoding='utf-8', newline='') as f:
        f.write(content)
    count += 1
    print(f'  ✓ {rel_path}')

print(f'\\n完成！共创建 {count} 个文件')
print('后端启动: cd backend && npm install && npm run dev')
print('管理后台启动: cd admin && npm install && npm run dev')
