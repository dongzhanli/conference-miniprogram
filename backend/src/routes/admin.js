const Router = require('@koa/router');
const router = new Router({ prefix: '/api/admin' });
const db = require('../config/db');
const { authMiddleware } = require('../middlewares/auth');

// 管理员登录（临时简化，无密码验证）
router.post('/login', async (ctx) => {
  const { username, password } = ctx.request.body;
  
  // 简化验证：演示用
  if (username === 'admin' && password === '123456') {
    ctx.body = {
      code: 0,
      data: {
        token: 'admin_token_' + Date.now(),
        user: { id: 1, name: '管理员', username: 'admin' }
      }
    };
  } else {
    ctx.body = { code: 401, message: '用户名或密码错误' };
  }
});

// 需要登录的接口
router.use(authMiddleware);

// 仪表盘统计
router.get('/stats/dashboard', async (ctx) => {
  try {
    const conferenceCount = db.prepare('SELECT COUNT(*) as count FROM conferences').get().count;
    const registrationCount = db.prepare('SELECT COUNT(*) as count FROM registrations WHERE status IN (1,2)').get().count;
    const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status = 1').get().count;
    const totalRevenue = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM orders WHERE status = 1').get().total;
    
    ctx.body = {
      code: 0,
      data: { conferenceCount, registrationCount, orderCount, totalRevenue }
    };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 会议列表
router.get('/conferences', async (ctx) => {
  try {
    const list = db.prepare(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM registrations WHERE conference_id = c.id) as reg_count
      FROM conferences c ORDER BY c.created_at DESC
    `).all();
    
    // 获取每个会议的票种
    for (let conf of list) {
      conf.tickets = db.prepare('SELECT * FROM tickets WHERE conference_id = ?').all(conf.id);
    }
    
    ctx.body = { code: 0, data: list };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 创建会议
router.post('/conferences', async (ctx) => {
  try {
    const { title, location, start_time, end_time, description, status } = ctx.request.body;
    const result = db.prepare(`
      INSERT INTO conferences (title, location, start_time, end_time, description, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(title, location, start_time, end_time, description || '', status ?? 1);
    
    ctx.body = { code: 0, message: '创建成功', data: { id: result.lastInsertRowid } };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 更新会议
router.put('/conferences/:id', async (ctx) => {
  try {
    const { id } = ctx.params;
    const { title, location, start_time, end_time, description, status } = ctx.request.body;
    
    db.prepare(`
      UPDATE conferences SET title=?, location=?, start_time=?, end_time=?, description=?, status=?
      WHERE id=?
    `).run(title, location, start_time, end_time, description || '', status ?? 1, id);
    
    ctx.body = { code: 0, message: '更新成功' };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 删除会议
router.delete('/conferences/:id', async (ctx) => {
  try {
    const { id } = ctx.params;
    db.prepare('DELETE FROM conferences WHERE id=?').run(id);
    ctx.body = { code: 0, message: '删除成功' };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 报名列表
router.get('/registrations', async (ctx) => {
  try {
    const { page = 1, pageSize = 10, conference_id, status, keyword } = ctx.query;
    const offset = (page - 1) * pageSize;
    
    let sql = `
      SELECT r.*, c.title as conference_title, t.name as ticket_name, t.price
      FROM registrations r
      LEFT JOIN conferences c ON r.conference_id = c.id
      LEFT JOIN tickets t ON r.ticket_id = t.id
      WHERE 1=1
    `;
    const params = [];
    
    if (conference_id) {
      sql += ' AND r.conference_id = ?';
      params.push(conference_id);
    }
    if (status !== undefined && status !== '') {
      sql += ' AND r.status = ?';
      params.push(status);
    }
    if (keyword) {
      sql += ' AND (r.name LIKE ? OR r.phone LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    
    // 获取总数
    const countSql = sql.replace('SELECT r.*, c.title as conference_title, t.name as ticket_name, t.price', 'SELECT COUNT(*) as total');
    const total = db.prepare(countSql).get(...params).total;
    
    // 获取列表
    sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(pageSize), offset);
    
    const list = db.prepare(sql).all(...params);
    
    ctx.body = { code: 0, data: { list, total, page: Number(page), pageSize: Number(pageSize) } };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 更新报名状态
router.put('/registrations/:id', async (ctx) => {
  try {
    const { id } = ctx.params;
    const { status } = ctx.request.body;
    
    db.prepare('UPDATE registrations SET status = ? WHERE id = ?').run(status, id);
    ctx.body = { code: 0, message: '更新成功' };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 订单列表
router.get('/orders', async (ctx) => {
  try {
    const { page = 1, pageSize = 10, status, order_no } = ctx.query;
    const offset = (page - 1) * pageSize;
    
    let sql = `
      SELECT o.*, r.name as user_name, c.title as conference_title
      FROM orders o
      LEFT JOIN registrations r ON o.registration_id = r.id
      LEFT JOIN conferences c ON r.conference_id = c.id
      WHERE 1=1
    `;
    const params = [];
    
    if (status !== undefined && status !== '') {
      sql += ' AND o.status = ?';
      params.push(status);
    }
    if (order_no) {
      sql += ' AND o.order_no LIKE ?';
      params.push(`%${order_no}%`);
    }
    
    // 获取总数
    const countSql = sql.replace('SELECT o.*, r.name as user_name, c.title as conference_title', 'SELECT COUNT(*) as total');
    const total = db.prepare(countSql).get(...params).total;
    
    // 获取列表
    sql += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(pageSize), offset);
    
    const list = db.prepare(sql).all(...params);
    
    ctx.body = { code: 0, data: { list, total, page: Number(page), pageSize: Number(pageSize) } };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 退款
router.post('/orders/:id/refund', async (ctx) => {
  try {
    const { id } = ctx.params;
    const { amount, reason } = ctx.request.body;
    
    const order = db.prepare('SELECT registration_id FROM orders WHERE id = ?').get(id);
    
    db.prepare(`
      UPDATE orders SET status = 2, refund_amount = ?, refund_reason = ?, refund_status = 1
      WHERE id = ?
    `).run(amount, reason, id);
    
    if (order?.registration_id) {
      db.prepare('UPDATE registrations SET status = 3 WHERE id = ?').run(order.registration_id);
    }
    
    ctx.body = { code: 0, message: '退款成功' };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

// 会议报名排行
router.get('/conference-rank', async (ctx) => {
  try {
    const list = db.prepare(`
      SELECT c.id, c.title,
        (SELECT COUNT(*) FROM registrations WHERE conference_id = c.id AND status IN (1,2)) as count
      FROM conferences c
      ORDER BY count DESC
    `).all();
    ctx.body = { code: 0, data: list };
  } catch (e) {
    ctx.body = { code: 500, message: e.message };
  }
});

module.exports = router;
