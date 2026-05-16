const db = require('../config/db');
const bcrypt = require('bcryptjs');
const { sign } = require('../utils/jwt');
const { success, error } = require('../utils/response');

// 手机号验证码登录（简化版，实际需接入短信服务）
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
