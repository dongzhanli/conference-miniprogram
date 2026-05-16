const Router = require('@koa/router');
const { login, wxLogin, register, sendCode, verifyCode } = require('../controllers/auth');

const router = new Router({ prefix: '/api/auth' });
router.post('/login', login);
router.post('/wxlogin', wxLogin);
router.post('/register', register);
router.post('/send-code', sendCode);
router.post('/verify-code', verifyCode);

module.exports = router;
