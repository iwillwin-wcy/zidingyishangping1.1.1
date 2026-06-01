'use strict';
require('dotenv').config();

const express = require('express');
const appCfg = require('./config/app');
const { corsMiddleware } = require('./middleware/cors');
const { ok } = require('./utils/response');

const goodsRoutes = require('./routes/goods');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/user');
const paymentRoutes = require('./routes/payment');
const communityRoutes = require('./routes/community');
const aiRoutes = require('./routes/ai');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const app = express();
app.disable('x-powered-by');
app.set('etag', false);

app.use(corsMiddleware);

// 支付回调需要 raw body 做签名验证，必须在 json 解析之前挂载
app.use(`${appCfg.apiPrefix || '/api'}/payment/notify`, express.raw({ type: 'application/json' }));

app.use(
  express.json({
    limit: '128kb',
    strict: true,
    type: ['application/json', 'text/json']
  })
);

function healthPayload() {
  return {
    ok: true,
    name: appCfg.name,
    time: new Date().toISOString(),
    store: require('./services/repo').getMode()
  };
}

app.get('/health', (req, res) => {
  ok(res, healthPayload());
});

const prefix = appCfg.apiPrefix || '/api';
app.get(`${prefix}/health`, (req, res) => {
  ok(res, healthPayload());
});
app.use(`${prefix}/goods`, goodsRoutes);
app.use(`${prefix}/cart`, cartRoutes);
app.use(`${prefix}/orders`, orderRoutes);
app.use(`${prefix}/user`, userRoutes);
app.use(`${prefix}/payment`, paymentRoutes);
app.use(`${prefix}/community`, communityRoutes);
app.use(`${prefix}/ai`, aiRoutes);
app.use(`${prefix}/auth`, authRoutes);
app.use(`${prefix}/admin`, adminRoutes);

app.use((req, res) => {
  res.status(404).json({ code: 404, msg: 'Not Found', data: null });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(500).json({ code: -1, msg: err.message || 'Internal Error', data: null });
});

const port = Number(process.env.PORT || process.env.SCF_PORT || 9000);
app.listen(port, () => {
  console.log(`[yaoxing] running at http://127.0.0.1:${port}${prefix}`);
});
