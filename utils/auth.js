const { request } = require("./request");

let loginPromise = null;

function getToken() {
  return wx.getStorageSync("token") || "";
}

function saveSession(data, extra = {}) {
  const session = {
    isLoggedIn: true,
    loginType: "wechat",
    openid: data.openid,
    nickName: extra.nickName || data.nickName || "曜行用户",
    avatarUrl: extra.avatarUrl || data.avatarUrl || "",
    bgUrl: "",
    memberLevel: "白银",
    updatedAt: new Date().toLocaleString()
  };
  wx.setStorageSync("userSession", session);
  const app = getApp();
  if (app) app.globalData.userSession = session;
  return session;
}

/**
 * 静默登录：无 token 时用 wx.login 换取后端 token（购物车等接口依赖）
 * @param {boolean} force 为 true 时清除旧 token 重新登录
 */
async function ensureToken(force = false) {
  if (force) {
    wx.removeStorageSync("token");
  } else {
    const existing = getToken();
    if (existing) return existing;
  }

  if (loginPromise) return loginPromise;

  loginPromise = (async () => {
    const loginRes = await new Promise((resolve, reject) => {
      wx.login({ success: resolve, fail: reject });
    });
    if (!loginRes || !loginRes.code) {
      throw new Error("获取登录凭证失败");
    }

    const data = await request({
      url: "/user/login",
      method: "POST",
      data: { code: loginRes.code },
      showError: false
    });

    if (!data || !data.token) {
      throw new Error("登录失败");
    }

    wx.setStorageSync("token", data.token);
    saveSession(data);
    return data.token;
  })();

  try {
    return await loginPromise;
  } finally {
    loginPromise = null;
  }
}

/** 用 token 刷新用户信息；失败则清除登录态 */
async function refreshSession() {
  const token = getToken();
  if (!token) return null;
  try {
    const data = await request({ url: "/user/me", showError: false });
    return saveSession(data);
  } catch (err) {
    wx.removeStorageSync("token");
    wx.removeStorageSync("userSession");
    const app = getApp();
    if (app) app.globalData.userSession = null;
    return null;
  }
}

module.exports = {
  getToken,
  ensureToken,
  refreshSession,
  saveSession
};
