// 价格计算工具：集中处理金额逻辑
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
