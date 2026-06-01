const { ensureToken, refreshSession } = require("./utils/auth");

App({
  globalData: {
    currentDesign: null,
    checkoutDraft: null,
    aiHistoryList: [],
    userSession: null
  },

  onLaunch() {
    this.globalData.aiHistoryList = wx.getStorageSync("aiHistoryList") || [];
    this.globalData.userSession = wx.getStorageSync("userSession") || null;

    // 静默登录 + 刷新会话（购物车等接口需要 token）
    ensureToken()
      .then(() => refreshSession())
      .catch(() => {
        /* 网络或后端不可用时忽略，各页自行降级 */
      });
  }
});
