'use strict';

const crypto = require('crypto');
const { getRepo } = require('./repo');
const { query } = require('../utils/db');

// 微信支付配置（从环境变量读取）
function getPayConfig() {
  return {
    mchid: process.env.WXPAY_MCHID || '',
    appId: process.env.WX_APPID || '',
    apiV3Key: process.env.WXPAY_API_V3_KEY || '',
    serialNo: process.env.WXPAY_SERIAL_NO || '',
    privateKeyPath: process.env.WXPAY_PRIVATE_KEY_PATH || '',
    notifyUrl: process.env.WXPAY_NOTIFY_URL || ''
  };
}

function isMockMode() {
  const cfg = getPayConfig();
  return !cfg.mchid || !cfg.apiV3Key;
}

// ── Mock 支付参数生成 ──
function buildMockPrepay(orderId, amount) {
  const timeStamp = String(Math.floor(Date.now() / 1000));
  const nonceStr = crypto.randomBytes(16).toString('hex');
  const prepayId = `mock_prepay_${orderId}_${Date.now()}`;
  const paySign = crypto.createHash('md5').update(`${timeStamp}${nonceStr}${prepayId}`).digest('hex');

  console.log(`[PAYMENT MOCK] order=${orderId} amount=${amount} prepayId=${prepayId}`);
  console.log('[PAYMENT MOCK] 如需真实支付，请配置 WXPAY_MCHID / WXPAY_API_V3_KEY / WXPAY_SERIAL_NO / WXPAY_PRIVATE_KEY_PATH');

  return {
    timeStamp,
    nonceStr,
    package: `prepay_id=${prepayId}`,
    signType: 'MD5',
    paySign,
    _mock: true
  };
}

// ── 真实支付参数生成（wechatpay-node-v3）──
async function buildRealPrepay(orderId, amount, openid) {
  const cfg = getPayConfig();
  const fs = require('fs');

  let privateKey;
  try {
    privateKey = fs.readFileSync(cfg.privateKeyPath, 'utf8');
  } catch (e) {
    throw new Error(`无法读取商户私钥: ${cfg.privateKeyPath}`);
  }

  let WxPay;
  try {
    const mod = await import('wechatpay-node-v3');
    WxPay = mod.default || mod;
  } catch (e) {
    console.error('[PAYMENT] wechatpay-node-v3 未安装，回退 Mock 模式');
    console.error('[PAYMENT] 安装: npm install wechatpay-node-v3');
    return buildMockPrepay(orderId, amount);
  }

  const pay = new WxPay({
    appid: cfg.appId,
    mchid: cfg.mchid,
    privateKey,
    serialNo: cfg.serialNo,
    apiV3Key: cfg.apiV3Key,
  });

  const params = {
    description: `曜行背包-${orderId}`,
    out_trade_no: orderId,
    notify_url: cfg.notifyUrl,
    amount: { total: amount, currency: 'CNY' },
    payer: { openid }
  };

  const result = await pay.transactions_jsapi(params);
  return {
    timeStamp: String(Math.floor(Date.now() / 1000)),
    nonceStr: crypto.randomBytes(16).toString('hex'),
    package: `prepay_id=${result.prepay_id}`,
    signType: 'RSA',
    paySign: result.paySign || '',
    _mock: false
  };
}

// ── 统一下单入口 ──
async function prepay(orderId, openid) {
  const repo = getRepo();
  const order = await repo.getOrder(openid, orderId);
  if (!order) throw new Error('订单不存在');
  if (order.status !== 'pending') throw new Error('订单状态不可支付');

  if (isMockMode()) {
    return buildMockPrepay(orderId, order.amount);
  }
  return buildRealPrepay(orderId, order.amount, openid);
}

// ── 支付回调验证 ──
async function handleNotify(headers, body) {
  if (isMockMode()) {
    console.log('[PAYMENT MOCK] 收到支付回调，直接标记已支付');
    // Mock 模式：从 body 解析订单号并标记已支付
    try {
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      const outTradeNo = data.out_trade_no;
      if (outTradeNo) {
        await query(
          "UPDATE orders SET status = 'paid', updated_at = NOW() WHERE id = ? AND status = 'pending'",
          [outTradeNo]
        );
      }
    } catch (e) { /* ignore */ }
    return { code: 'SUCCESS', message: 'OK (mock)' };
  }

  // 真实模式：验证签名 + 更新订单状态
  const cfg = getPayConfig();
  const fs = require('fs');
  let privateKey;
  try {
    privateKey = fs.readFileSync(cfg.privateKeyPath, 'utf8');
  } catch (e) {
    throw new Error('无法读取商户私钥');
  }

  const { default: WxPay } = await import('wechatpay-node-v3');
  const pay = new WxPay({
    appid: cfg.appId,
    mchid: cfg.mchid,
    privateKey,
    serialNo: cfg.serialNo,
    apiV3Key: cfg.apiV3Key,
  });

  // 验证通知签名
  const verified = pay.verifySign({
    timestamp: headers['wechatpay-timestamp'],
    nonce: headers['wechatpay-nonce'],
    body: typeof body === 'string' ? body : JSON.stringify(body),
    serial: headers['wechatpay-serial'],
    signature: headers['wechatpay-signature'],
  });

  if (!verified) {
    console.error('[PAYMENT] 支付回调签名验证失败');
    return { code: 'FAIL', message: '签名验证失败' };
  }

  const data = typeof body === 'string' ? JSON.parse(body) : body;
  const resource = data.resource || {};
  const ciphertext = resource.ciphertext;

  if (!ciphertext) {
    return { code: 'FAIL', message: '缺少加密数据' };
  }

  // 解密回调数据
  const decrypted = pay.decipher(ciphertext);
  const notify = JSON.parse(decrypted);
  const outTradeNo = notify.out_trade_no;

  if (outTradeNo) {
    await query(
      "UPDATE orders SET status = 'paid', updated_at = NOW() WHERE id = ? AND status = 'pending'",
      [outTradeNo]
    );
  }

  console.log(`[PAYMENT] 支付回调处理成功 order=${outTradeNo}`);
  return { code: 'SUCCESS', message: 'OK' };
}

module.exports = { prepay, handleNotify, getPayConfig, isMockMode };
