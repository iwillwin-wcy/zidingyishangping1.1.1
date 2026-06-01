/**
 * AI Controller — 配置/图案/3D 模型生成
 *
 * 当前所有端点返回 Mock 数据。启用真实 AI：
 *   1. 设置环境变量 AI_API_KEY 或 LLM_API_KEY
 *   2. 取消 callRealLLM / callRealImageGen / callReal3DGen 注释并实现
 *   3. isMockMode() 会自动路由到真实实现
 *
 * 端口：
 *   POST /api/ai/config/generate  — 推荐包型/颜色/配件组合
 *   POST /api/ai/pattern/generate — 生成背包图案（图片URL）
 *   POST /api/ai/model/generate   — 生成 3D 模型预览
 *   GET  /api/ai/result/:taskId   — 查询异步任务结果
 */

'use strict';

const { ok, fail } = require('../utils/response');

// ── Mock 数据工厂 ──

function buildMockConfig(prompt) {
  const bagTypes = ['male', 'female'];
  const colorIds = ['black', 'navy', 'khaki', 'mintGreen', 'sakuraPink'];
  const accIds = ['computerCompartment', 'cupPocket', 'reflectiveStrip', 'leatherPendant', 'badgeBuckle'];
  const bagIdx = String(prompt || '').includes('女') ? 1 : 0;
  return {
    bagTypeId: bagTypes[bagIdx],
    colorId: colorIds[Math.floor(Math.random() * colorIds.length)],
    accessoryIds: accIds.sort(() => Math.random() - 0.5).slice(0, 4),
    reason: `根据"${(prompt || '').substring(0, 30)}"为你推荐：${bagTypes[bagIdx] === 'male' ? '男款' : '女款'}包型搭配${4}个配件的组合方案。`,
    provider: 'mock',
    _mock: true
  };
}

function buildMockPattern(prompt) {
  const encoded = encodeURIComponent(String(prompt || 'AI图案').substring(0, 40));
  return {
    imageUrl: `https://dummyimage.com/512x512/111827/ffffff.png&text=${encoded}`,
    thumbnailUrl: `https://dummyimage.com/200x200/111827/ffffff.png&text=${encoded}`,
    prompt: prompt || '',
    provider: 'mock',
    _mock: true
  };
}

function buildMockModel(params) {
  const { prompt, imageUrl } = params || {};
  const encoded = encodeURIComponent(String(prompt || '3D模型').substring(0, 30));
  return {
    modelUrl: `https://dummyimage.com/600x400/1e3a8a/ffffff.png&text=3D+Model+${encoded}`,
    format: 'glb',
    thumbnailUrl: `https://dummyimage.com/200x200/1e3a8a/ffffff.png&text=3D+Preview`,
    taskId: `mock_model_${Date.now()}`,
    provider: 'mock',
    status: 'completed',
    _mock: true
  };
}

// ── 是否 Mock 模式 ──

function isMockMode() {
  return !process.env.AI_API_KEY && !process.env.LLM_API_KEY;
}

// ── [预留] 真实 LLM 调用 (config) ──
// async function callRealLLM(prompt) {
//   // 接入 Claude / GPT / 豆包 等大语言模型
//   // 返回 { bagTypeId, colorId, accessoryIds, reason }
// }

// ── [预留] 真实图像生成 (pattern) ──
// async function callRealImageGen(prompt) {
//   // 接入 Stable Diffusion / DALL-E / Midjourney API
//   // 返回 { imageUrl, thumbnailUrl }
// }

// ── [预留] 真实 3D 生成 (model) ──
// async function callReal3DGen(params) {
//   // 接入 Meshy / Luma / Rodin 等 3D 生成服务
//   // 返回 { modelUrl, format, thumbnailUrl, taskId, status }
// }

// ── 端点实现 ──

// POST /api/ai/config/generate
exports.generateConfig = async (req, res) => {
  try {
    const { prompt } = req.body || {};
    if (!prompt) return fail(res, 400, '缺少 prompt 参数', 400);

    if (isMockMode()) {
      console.log(`[AI CONFIG MOCK] prompt="${String(prompt).substring(0, 60)}"`);
      return ok(res, buildMockConfig(prompt));
    }

    // real: const result = await callRealLLM(prompt);
    // return ok(res, result);
    return ok(res, buildMockConfig(prompt));
  } catch (e) {
    fail(res, 500, e.message || 'AI 配置生成失败', -1);
  }
};

// POST /api/ai/pattern/generate
exports.generatePattern = async (req, res) => {
  try {
    const { prompt } = req.body || {};
    if (!prompt) return fail(res, 400, '缺少 prompt 参数', 400);

    if (isMockMode()) {
      console.log(`[AI PATTERN MOCK] prompt="${String(prompt).substring(0, 60)}"`);
      return ok(res, buildMockPattern(prompt));
    }

    // real: const result = await callRealImageGen(prompt);
    // return ok(res, result);
    return ok(res, buildMockPattern(prompt));
  } catch (e) {
    fail(res, 500, e.message || 'AI 图案生成失败', -1);
  }
};

// POST /api/ai/model/generate
exports.generateModel = async (req, res) => {
  try {
    const { prompt, imageUrl, style } = req.body || {};

    if (isMockMode()) {
      console.log(`[AI MODEL MOCK] prompt="${String(prompt || '').substring(0, 60)}"`);
      return ok(res, buildMockModel({ prompt, imageUrl }));
    }

    // real: const result = await callReal3DGen({ prompt, imageUrl, style });
    // return ok(res, result);
    return ok(res, buildMockModel({ prompt, imageUrl }));
  } catch (e) {
    fail(res, 500, e.message || 'AI 模型生成失败', -1);
  }
};

// GET /api/ai/result/:taskId
exports.getResult = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!taskId) return fail(res, 400, '缺少 taskId', 400);

    // 当前 Mock：返回已完成状态
    ok(res, {
      taskId,
      status: 'completed',
      result: buildMockModel({ prompt: '3D模型' }),
      _mock: true
    });
  } catch (e) {
    fail(res, 500, e.message || '查询失败', -1);
  }
};
