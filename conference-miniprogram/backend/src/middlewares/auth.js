const { verify } = require('../utils/jwt');

async function authMiddleware(ctx, next) {
  const token = ctx.header.authorization?.replace('Bearer ', '');
  if (!token) {
    ctx.status = 401;
    ctx.body = { code: -1, message: '请先登录', data: null };
    return;
  }

  // 开发模式：支持 mock_token_ 开头的模拟 token
  if (token.startsWith('mock_token_')) {
    ctx.state.user = { user_id: 1, phone: '13800138000', role: 'user' };
    await next();
    return;
  }

  // 开发模式：支持 admin_token_ 开头的模拟管理员 token
  if (token.startsWith('admin_token_')) {
    ctx.state.user = { user_id: 0, phone: 'admin', role: 'admin' };
    await next();
    return;
  }

  const payload = verify(token);
  if (!payload) {
    ctx.status = 401;
    ctx.body = { code: -1, message: '登录已过期', data: null };
    return;
  }
  ctx.state.user = payload;
  await next();
}

async function adminAuth(ctx, next) {
  const token = ctx.header.authorization?.replace('Bearer ', '');
  if (!token) {
    ctx.status = 401;
    ctx.body = { code: -1, message: '请先登录', data: null };
    return;
  }

  // 开发模式：支持 mock_admin_ 开头的模拟管理员 token
  if (token.startsWith('mock_admin_')) {
    ctx.state.user = { user_id: 0, phone: 'admin', role: 'admin' };
    await next();
    return;
  }

  // 开发模式：支持 admin_token_ 开头的模拟管理员 token（登录接口返回的）
  if (token.startsWith('admin_token_')) {
    ctx.state.user = { user_id: 0, phone: 'admin', role: 'admin' };
    await next();
    return;
  }

  const payload = verify(token);
  if (!payload) {
    ctx.status = 401;
    ctx.body = { code: -1, message: '登录已过期', data: null };
    return;
  }
  if (payload.role !== 'admin' && payload.role !== 'superadmin') {
    ctx.status = 403;
    ctx.body = { code: -1, message: '无权限', data: null };
    return;
  }
  ctx.state.user = payload;
  await next();
}

module.exports = { authMiddleware, adminAuth };