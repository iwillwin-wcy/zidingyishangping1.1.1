function defaultBg() {
  return "";
}

function buildBgStyle(bgUrl) {
  if (bgUrl) return `background-image:url(${bgUrl});background-size:cover;background-position:center;`;
  return "background: linear-gradient(160deg, #111827 0%, #374151 100%);";
}

function ensureSession() {
  const app = getApp();
  const s = app.globalData.userSession || wx.getStorageSync("userSession") || null;
  return s;
}

Page({
  data: {
    form: {
      nickName: "",
      nickNameShort: "我",
      avatarUrl: "",
      bgUrl: ""
    },
    bgStyle: buildBgStyle("")
  },

  onLoad() {
    const s = ensureSession();
    if (!s || !s.isLoggedIn) {
      wx.showToast({ title: "请先登录", icon: "none" });
      wx.navigateBack({ delta: 1 });
      return;
    }
    const nickName = s.nickName || "用户名称";
    const form = {
      nickName,
      nickNameShort: String(nickName).slice(0, 1),
      avatarUrl: s.avatarUrl || "",
      bgUrl: s.bgUrl || defaultBg()
    };
    this.setData({ form, bgStyle: buildBgStyle(form.bgUrl) });
  },

  onNickInput(e) {
    const nickName = e.detail.value;
    this.setData({
      form: { ...this.data.form, nickName, nickNameShort: String(nickName || "我").slice(0, 1) }
    });
  },

  pickAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["album"],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file || !file.tempFilePath) return;
        this.setData({ form: { ...this.data.form, avatarUrl: file.tempFilePath } });
      }
    });
  },

  pickBackground() {
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["album"],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file || !file.tempFilePath) return;
        const bgUrl = file.tempFilePath;
        this.setData({ form: { ...this.data.form, bgUrl }, bgStyle: buildBgStyle(bgUrl) });
      }
    });
  },

  save() {
    const nickName = String(this.data.form.nickName || "").trim();
    if (!nickName) {
      wx.showToast({ title: "请输入昵称", icon: "none" });
      return;
    }
    const app = getApp();
    const prev = ensureSession();
    if (!prev) return;
    const session = {
      ...prev,
      nickName,
      avatarUrl: this.data.form.avatarUrl || "",
      bgUrl: this.data.form.bgUrl || "",
      updatedAt: new Date().toLocaleString()
    };
    app.globalData.userSession = session;
    wx.setStorageSync("userSession", session);
    wx.showToast({ title: "已保存", icon: "success" });
    setTimeout(() => wx.navigateBack({ delta: 1 }), 350);
  },

  logout() {
    wx.showModal({
      title: "退出登录",
      content: "确定要退出登录吗？",
      confirmColor: "#111827",
      success: (res) => {
        if (!res.confirm) return;
        const app = getApp();
        app.globalData.userSession = null;
        wx.removeStorageSync("userSession");
        wx.showToast({ title: "已退出", icon: "success" });
        setTimeout(() => wx.navigateBack({ delta: 1 }), 350);
      }
    });
  }
});

