const Router = require('@koa/router');
const ticket = require('../controllers/ticket');
const { adminAuth } = require('../middlewares/auth');

const router = new Router({ prefix: '/api/tickets' });

router.get('/', adminAuth, ticket.list);
router.post('/', adminAuth, ticket.create);
router.put('/:id', adminAuth, ticket.update);
router.delete('/:id', adminAuth, ticket.remove);

module.exports = router;
