const Koa = require('koa');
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
const ticketRoutes = require('./routes/ticket');
app.use(ticketRoutes.routes()).use(ticketRoutes.allowedMethods())