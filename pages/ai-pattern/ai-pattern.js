// AI图案页：输入图案描述，生成图案并应用到DIY预览
const { generatePatternByAI } = require("../../services/ai");

Page({
  data: {
    inputText: "",
    loading: false,
    result: null,
    position: "center"
  },

  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  onPositionChange(e) {
    this.setData({ position: e.detail.value });
    if (this.data.result) {
      this.setData({ result: { ...this.data.result, position: e.detail.value } });
    }
  },

  async generate() {
    if (!this.data.inputText.trim()) {
      wx.showToast({ title: "请先输入图案描述", icon: "none" });
      return;
    }
    this.setData({ loading: true, result: null });
    try {
      const result = await generatePatternByAI(this.data.inputText.trim());
      result.position = this.data.position;
      this.setData({ result });
      this.saveHistory(this.data.inputText.trim(), result);
      wx.showToast({ title: "图案生成成功", icon: "success" });
    } catch (err) {
      wx.showToast({ title: "生成失败，请重试", icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },

  applyToDIY() {
    if (!this.data.result) return;
    const app = getApp();
    // 只应用图案，不覆盖用户已有包型/颜色选择
    app.globalData.currentDesign = {
      aiPattern: this.data.result
    };
    wx.navigateTo({ url: "/pages/diy/diy" });
  },

  saveHistory(inputText, result) {
    const app = getApp();
    const record = {
      id: `ai_pattern_${Date.now()}`,
      type: "pattern",
      typeLabel: "AI图案方案",
      inputText,
      createdAt: new Date().toLocaleString(),
      designPayload: {
        aiPattern: result
      }
    };
    app.globalData.aiHistoryList = [record, ...(app.globalData.aiHistoryList || [])];
    wx.setStorageSync("aiHistoryList", app.globalData.aiHistoryList);
  }
});
