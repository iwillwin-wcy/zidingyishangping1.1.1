// AI 服务层：统一入口，封装配置推荐、图案生成、3D 建模三条路径
const { request } = require("../utils/request");
const { PLACEHOLDER } = require("../utils/image");

const APP_CONFIG = {
  // Mock 兜底色板/配件（不再依赖 config/app-config.js，减少耦合）
  fallbackColors: [
    { id: "black", name: "黑" }, { id: "navy", name: "藏青" },
    { id: "khaki", name: "卡其" }, { id: "mintGreen", name: "薄荷绿" },
    { id: "sakuraPink", name: "樱花粉" }, { id: "warmOrange", name: "暖橙" }
  ],
  fallbackAccessories: [
    "computerCompartment", "cupPocket", "reflectiveStrip",
    "leatherPendant", "badgeBuckle", "earphoneBag"
  ]
};

function simulateDelay(ms = 800) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── 1. AI 配置推荐 (LLM) ──
async function generateConfigByAI(userText) {
  try {
    const data = await request({
      url: "/ai/config/generate",
      method: "POST",
      data: { prompt: userText }
    });
    return data;
  } catch (error) {
    // 兜底：本地生成一份可用方案
    await simulateDelay();
    const c = APP_CONFIG.fallbackColors;
    const color = c[Math.floor(Math.random() * c.length)];
    const acc = APP_CONFIG.fallbackAccessories.sort(() => Math.random() - 0.5).slice(0, 4);
    return {
      bagTypeId: String(userText || '').includes('女') ? 'female' : 'male',
      colorId: color.id,
      accessoryIds: acc,
      reason: '当前为离线兜底模式，已自动返回一套可用方案。',
      provider: 'fallback',
      _mock: true
    };
  }
}

// ── 2. AI 图案生成 (图像模型) ──
async function generatePatternByAI(userText) {
  try {
    const data = await request({
      url: "/ai/pattern/generate",
      method: "POST",
      data: { prompt: userText }
    });
    return data;
  } catch (error) {
    await simulateDelay();
    return {
      imageUrl: PLACEHOLDER,
      thumbnailUrl: PLACEHOLDER,
      prompt: userText,
      provider: 'fallback',
      _mock: true
    };
  }
}

// ── 3. AI 3D 建模 (3D 生成服务) ──
async function generateModelByAI(params = {}) {
  const { prompt, imageUrl, style } = params;
  try {
    const data = await request({
      url: "/ai/model/generate",
      method: "POST",
      data: { prompt, imageUrl, style }
    });
    return data;
  } catch (error) {
    await simulateDelay(1500);
    return {
      modelUrl: PLACEHOLDER,
      format: 'glb',
      thumbnailUrl: PLACEHOLDER,
      taskId: `fallback_model_${Date.now()}`,
      provider: 'fallback',
      status: 'completed',
      _mock: true
    };
  }
}

module.exports = {
  generateConfigByAI,
  generatePatternByAI,
  generateModelByAI
};
