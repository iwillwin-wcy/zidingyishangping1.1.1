'use strict';

const express = require('express');
const paymentController = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// 支付回调不需要认证（微信服务器调用）
router.post('/notify', paymentController.notify);

// 预支付接口需要认证
router.post('/prepay/:orderId', requireAuth, paymentController.prepay);

module.exports = router;
