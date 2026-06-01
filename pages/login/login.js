const { request } = require("../../utils/request");

function safeBackToProfile() {
  wx.navigateBack({
    delta: 1,
    fail: () => {
      wx.switchTab({ url: "/pages/profile/profile" });
    }
  });
}

Page({
  data: {
    tab: "wechat",
    phone: "",
    code: "",
    sending: false,
    countdown: 0
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (!tab) return;
    this.setData({ tab });
  },

  // ── 微信登录：wx.login → POST /api/user/login → 存储 token ──
  async wechatLogin() {
    try {
      // 1. 获取微信临时 code
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        });
      });

      if (!loginRes.code) {
        wx.showToast({ title: "获取登录凭证失败", icon: "none" });
        return;
      }

      // 2. 调后端登录接口，换取 token
      const data = await request({
        url: "/user/login",
        method: "POST",
        data: { code: loginRes.code }
      });

      // 3. 存储 token 和用户信息
      wx.setStorageSync("token", data.token);
      const session = {
        isLoggedIn: true,
        loginType: "wechat",
        openid: data.openid,
        nickName: "曜行用户",
        avatarUrl: "",
        bgUrl: "",
        memberLevel: "白银",
        updatedAt: new Date().toLocaleString()
      };
      wx.setStorageSync("userSession", session);
      const app = getApp();
      app.globalData.userSession = session;

      wx.showToast({ title: "登录成功", icon: "success" });
      setTimeout(() => safeBackToProfile(), 350);
    } catch (err) {
      wx.showToast({ title: "登录失败，请重试", icon: "none" });
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value });
  },

  async sendCode() {
    const phone = String(this.data.phone || "").trim();
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: "请输入正确手机号", icon: "none" });
      return;
    }
    this.setData({ sending: true });
    try {
      await request({ url: "/auth/sms/send", data: { phone } });
      wx.showToast({ title: "验证码已发送", icon: "success" });
      this.startCountdown();
    } catch (err) {
      wx.showToast({ title: "短信服务暂未开通", icon: "none" });
    } finally {
      this.setData({ sending: false });
    }
  },

  startCountdown() {
    this.setData({ countdown: 60 });
    if (this._timer) clearInterval(this._timer);
    this._timer = setInterval(() => {
      const left = this.data.countdown - 1;
      if (left <= 0) {
        clearInterval(this._timer);
        this._timer = null;
        this.setData({ countdown: left });
      } else {
        this.setData({ countdown: left });
      }
    }, 1000);
  },

  onUnload() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  },

  async phoneLogin() {
    const phone = String(this.data.phone || "").trim();
    const code = String(this.data.code || "").trim();
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: "请输入正确手机号", icon: "none" });
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      wx.showToast({ title: "请输入6位验证码", icon: "none" });
      return;
    }
    try {
      const resp = await request({ url: "/auth/sms/verify", data: { phone, code } });
      const session = {
        isLoggedIn: true,
        loginType: "phone",
        nickName: (resp && resp.nickName) || `用户${phone.slice(-4)}`,
        avatarUrl: (resp && resp.avatarUrl) || "",
        bgUrl: (resp && resp.bgUrl) || "",
        memberLevel: (resp && resp.memberLevel) || "白银",
        accountId: (resp && resp.accountId) || `p_${phone}`,
        phone,
        updatedAt: new Date().toLocaleString()
      };
      wx.setStorageSync("userSession", session);
      const app = getApp();
      app.globalData.userSession = session;
      wx.showToast({ title: "登录成功", icon: "success" });
      setTimeout(() => safeBackToProfile(), 350);
    } catch (err) {
      wx.showToast({ title: "短信登录暂未开通", icon: "none" });
    }
  }
});
