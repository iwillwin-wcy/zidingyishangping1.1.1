// 我的页面：个人中心、订单入口、DIY方案与AI历史
const APP_CONFIG = require("../../config/app-config");

const STORAGE_KEYS = {
  userSession: "userSession",
  authInbox: "authInbox",
  authOutbox: "authOutbox",
  authHistory: "authHistory"
};

function nowText() {
  return new Date().toLocaleString();
}

/** 待处理留在 authInbox；已处理的迁入 authHistory（兼容旧数据） */
function loadAuthMessages() {
  let inbox = wx.getStorageSync(STORAGE_KEYS.authInbox) || [];
  let history = wx.getStorageSync(STORAGE_KEYS.authHistory) || [];
  if (!Array.isArray(inbox)) inbox = [];
  if (!Array.isArray(history)) history = [];

  const pending = [];
  const toHistory = [];

  inbox.forEach((item) => {
    const status = item.status || "pending";
    if (status === "pending") {
      pending.push(item);
    } else {
      toHistory.push({
        ...item,
        processedAt: item.processedAt || item.createdAt || nowText()
      });
    }
  });

  if (toHistory.length) {
    history = [...toHistory, ...history];
    wx.setStorageSync(STORAGE_KEYS.authInbox, pending);
    wx.setStorageSync(STORAGE_KEYS.authHistory, history);
  }

  return { pending, history };
}

function moveAuthToHistory(id, status) {
  const inbox = wx.getStorageSync(STORAGE_KEYS.authInbox) || [];
  const idx = inbox.findIndex((x) => x.id === id);
  if (idx < 0) return null;

  const item = {
    ...inbox[idx],
    status,
    processedAt: nowText()
  };
  inbox.splice(idx, 1);

  const history = wx.getStorageSync(STORAGE_KEYS.authHistory) || [];
  history.unshift(item);

  wx.setStorageSync(STORAGE_KEYS.authInbox, inbox);
  wx.setStorageSync(STORAGE_KEYS.authHistory, history);
  return { pending: inbox, history };
}

function getSession() {
  const app = getApp();
  return app.globalData.userSession || wx.getStorageSync(STORAGE_KEYS.userSession) || null;
}

function buildUserView(session) {
  if (!session || !session.isLoggedIn) {
    return {
      id: "",
      name: "",
      nameShort: "我",
      level: "",
      avatarUrl: "",
      bgUrl: ""
    };
  }
  const name = session.nickName || "用户";
  return {
    id: session.openid || session.accountId || "",
    name,
    nameShort: String(name || "我").slice(0, 1),
    level: session.memberLevel || "白银",
    avatarUrl: session.avatarUrl || "",
    bgUrl: session.bgUrl || ""
  };
}

function buildUserCardStyle(bgUrl) {
  if (bgUrl) return `background-image:url(${bgUrl});`;
  return "background: linear-gradient(160deg, #111827 0%, #374151 100%);";
}

Page({
  data: {
    brand: APP_CONFIG.brand,
    aiHistoryList: [],
    isLoggedIn: false,
    userCardStyle: buildUserCardStyle(""),
    user: {
      id: "",
      name: "",
      nameShort: "",
      level: "",
      avatarUrl: "",
      bgUrl: ""
    },
    authInbox: [],
    authHistory: [],
    showAuthHistory: false
  },

  onShow() {
    const app = getApp();
    const session = getSession();
    const isLoggedIn = !!(session && session.isLoggedIn);
    const user = buildUserView(session);
    const { pending, history } = loadAuthMessages();
    this.setData({
      aiHistoryList: app.globalData.aiHistoryList || [],
      isLoggedIn,
      user,
      userCardStyle: buildUserCardStyle(user.bgUrl),
      authInbox: pending,
      authHistory: history
    });
  },

  toggleAuthHistory() {
    this.setData({ showAuthHistory: !this.data.showAuthHistory });
  },

  tapUserCard() {
    const session = getSession();
    if (!session || !session.isLoggedIn) {
      wx.navigateTo({ url: "/pages/login/login" });
      return;
    }
    wx.navigateTo({ url: "/pages/profile-edit/profile-edit" });
  },

  reuseHistory(e) {
    const index = e.currentTarget.dataset.index;
    const history = this.data.aiHistoryList[index];
    if (!history) return;
    const app = getApp();
    app.globalData.currentDesign = history.designPayload;
    wx.navigateTo({ url: "/pages/diy/diy" });
  },

  approveAuth(e) {
    const id = e.currentTarget.dataset.id;
    const result = moveAuthToHistory(id, "approved");
    if (!result) return;
    wx.showToast({ title: "已同意授权", icon: "success" });
    this.setData({
      authInbox: result.pending,
      authHistory: result.history,
      showAuthHistory: true
    });
  },

  rejectAuth(e) {
    const id = e.currentTarget.dataset.id;
    const result = moveAuthToHistory(id, "rejected");
    if (!result) return;
    wx.showToast({ title: "已拒绝", icon: "none" });
    this.setData({
      authInbox: result.pending,
      authHistory: result.history,
      showAuthHistory: true
    });
  },

  logout(e) {
    // 防止点击 menu-item 触发其他事件
    if (e && e.stopPropagation) e.stopPropagation();
    wx.showModal({
      title: "退出登录",
      content: "确定要退出登录吗？",
      confirmColor: "#111827",
      success: (res) => {
        if (!res.confirm) return;
        const app = getApp();
        app.globalData.userSession = null;
        wx.removeStorageSync(STORAGE_KEYS.userSession);
        wx.removeStorageSync("token");
        wx.showToast({ title: "已退出", icon: "success" });
        this.onShow();
      }
    });
  }
});
