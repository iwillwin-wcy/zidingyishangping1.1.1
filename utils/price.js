/**
 * 价格计算工具
 *
 * 价格单位约定（双域共存模型）：
 *
 *   DIY 域（元）：
 *     - APP_CONFIG.baseBags[].basePrice, accessories[].price 均以元为单位
 *     - calculateTotal() 返回元（如 368.00）
 *     - designSnapshot.totalPrice 存元
 *
 *   DB 域（分）：
 *     - goods.price, orders.amount, order_items.price 均以 INT 分存储
 *     - 展示前必须调 toYuan() 转换，入库前必须调 toCents() 转换
 *
 *   转换函数：
 *     toYuan(cents)   → 展示用字符串 "299.00"
 *     toYuanNum(cents) → 计算用数值 299
 *     toCents(yuan)   → 存储用整数 29900
 *
 *   边界：购物车/订单创建时需做域转换
 *     - cart.js decorateItem: DB 商品价格（分）→ totalPrice（元）
 *     - mysqlRepo.createOrder: DIY totalPrice（元）→ amount（分）
 */
const APP_CONFIG = require("../config/app-config");

function calculateTotal({ bagTypeId, accessoryIds = [], hasAIGeneratedConfig = false, hasAIPattern = false }) {
  let total = 0;

  const baseBag = APP_CONFIG.baseBags.find((item) => item.id === bagTypeId);
  if (baseBag) {
    total += baseBag.basePrice;
  }

  const allAccessories = [...APP_CONFIG.accessories.functional, ...APP_CONFIG.accessories.decorative];
  accessoryIds.forEach((id) => {
    const found = allAccessories.find((item) => item.id === id);
    if (found) total += found.price;
  });

  if (hasAIGeneratedConfig) total += APP_CONFIG.aiFee.configGenerate;
  if (hasAIPattern) total += APP_CONFIG.aiFee.patternGenerate;

  return Number(total.toFixed(2));
}

// ── 价格单位转换：全链路用「分」计算，「元」展示 ──

function toCents(yuan) {
  const y = Number(yuan || 0);
  return Math.round(y * 100);
}

function toYuan(cents) {
  const c = Number(cents || 0);
  return (c / 100).toFixed(2);
}

function toYuanNum(cents) {
  return Number(cents || 0) / 100;
}

module.exports = {
  calculateTotal,
  toCents,
  toYuan,
  toYuanNum
};
