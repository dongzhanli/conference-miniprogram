const Router = require('@koa/router');
const { createOrder, pay, notify, queryOrder } = require('../controllers/payment');
const { authMiddleware } = require('../middlewares/auth');

const router = new Router({ prefix: '/api/pay' });
router.post('/create', authMiddleware, createOrder);
router.post('/notify', notify);
router.get('/query', authMiddleware, queryOrder);
router.post('/mock-pay', authMiddleware, pay);

module.exports = router;
