const Router = require('@koa/router');
const { profile, updateProfile, myConferences, myOrders } = require('../controllers/user');
const { authMiddleware } = require('../middlewares/auth');

const router = new Router({ prefix: '/api/user' });
router.get('/profile', authMiddleware, profile);
router.put('/profile', authMiddleware, updateProfile);
router.get('/my-conferences', authMiddleware, myConferences);
router.get('/my-orders', authMiddleware, myOrders);

module.exports = router;
