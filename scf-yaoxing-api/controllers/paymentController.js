'use strict';

const { ok, fail } = require('../utils/response');
const { prepay, handleNotify, isMockMode } = require('../services/payment');

exports.prepay = async (req, res) => {
  try {
    const orderId = req.params.orderId;
    if (!orderId) return fail(res, 400, '缺少订单号', 400);

    const params = await prepay(orderId, req.openid);
    ok(res, {
      paymentParams: params,
      mockMode: isMockMode()
    });
  } catch (e) {
    console.error('[PAYMENT] 预支付失败:', e.message);
    fail(res, 500, e.message || '预支付失败', -1);
  }
};

exports.notify = async (req, res) => {
  try {
    const result = await handleNotify(req.headers, req.body);
    res.status(200).send(result);
  } catch (e) {
    console.error('[PAYMENT] 回调处理失败:', e.message);
    res.status(500).send({ code: 'FAIL', message: e.message });
  }
};
