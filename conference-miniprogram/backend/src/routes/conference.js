const Router = require('@koa/router');
const { list, detail, create, update, remove } = require('../controllers/conference');
const { authMiddleware } = require('../middlewares/auth');

const router = new Router({ prefix: '/api/conferences' });
router.get('/', list);
router.get('/:id', detail);
router.post('/', authMiddleware, create);
router.put('/:id', authMiddleware, update);
router.delete('/:id', authMiddleware, remove);

module.exports = router;
