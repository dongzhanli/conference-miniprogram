const Router = require('@koa/router');
const { createReg, listMy, detail, cancel, refund } = require('../controllers/registration');
const { authMiddleware } = require('../middlewares/auth');

const router = new Router({ prefix: '/api/registrations' });
router.post('/', authMiddleware, createReg);
router.get('/my', authMiddleware, listMy);
router.get('/:id', authMiddleware, detail);
router.post('/:id/cancel', authMiddleware, cancel);
router.post('/:id/refund', authMiddleware, refund);

module.exports = router;
