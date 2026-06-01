// DIY页：选包型、选颜色、选配件、AI图案应用、实时预览、加入购物车
const APP_CONFIG = require("../../config/app-config");
const { calculateTotal } = require("../../utils/price");
const { generateConfigByAI, generatePatternByAI } = require("../../services/ai");

Page({
  data: {
    config: APP_CONFIG,
    selectedBagTypeId: "",
    selectedColorId: "",
    selectedAccessoryIds: [],
    selectedAccessoryMap: {},
    selectedBagTypeName: "请选择包型",
    previewColorHex: "#E5E7EB",
    aiPattern: null,
    hasAIGeneratedConfig: false,
    // AI弹窗态（配置）
    showAIConfigModal: false,
    aiConfigDraftPrompt: "",
    aiConfigDraftResult: null,
    aiConfigDraftView: {
      bagTypeName: "—",
      colorName: "—",
      accessoryNames: "—"
    },
    aiConfigLoading: false,
    // AI弹窗态（图案）
    showAIPatternModal: false,
    aiPatternDraftPrompt: "",
    aiPatternDraftResult: null,
    aiPatternLoading: false,
    totalPrice: 0,
    publishToCommunity: false,
    publishTitle: "",
    publishOpenSource: true
  },

  onShow() {
    const app = getApp();
    const current = app.globalData.currentDesign;
    if (current) {
      app.globalData.currentDesign = null;
      this.setData(
        {
          selectedBagTypeId: current.bagTypeId || this.data.selectedBagTypeId,
          selectedColorId: current.colorId || this.data.selectedColorId,
          selectedAccessoryIds: current.accessoryIds || this.data.selectedAccessoryIds,
          aiPattern: current.aiPattern || this.data.aiPattern,
          hasAIGeneratedConfig: !!current.fromAIConfig
        },
        () => {
          this.syncPreviewFields();
          this.updatePrice();
        }
      );
    }
  },

  selectBagType(e) {
    this.setData({ selectedBagTypeId: e.currentTarget.dataset.id });
    this.syncPreviewFields();
    this.updatePrice();
  },

  selectColor(e) {
    if (!this.data.selectedBagTypeId) {
      wx.showToast({ title: "请先选择基础包型", icon: "none" });
      return;
    }
    this.setData({ selectedColorId: e.currentTarget.dataset.id });
    this.syncPreviewFields();
    this.updatePrice();
  },

  toggleAccessory(e) {
    if (!this.data.selectedBagTypeId) {
      wx.showToast({ title: "请先选择基础包型", icon: "none" });
      return;
    }
    const id = e.currentTarget.dataset.id;
    const list = [...this.data.selectedAccessoryIds];
    const index = list.indexOf(id);
    if (index >= 0) list.splice(index, 1);
    else list.push(id);
    this.setData({
      selectedAccessoryIds: list,
      selectedAccessoryMap: this.buildAccessoryMap(list)
    });
    this.updatePrice();
  },

  noop() {},

  handleAIConfig() {
    this.setData({
      showAIConfigModal: true,
      aiConfigDraftResult: null
    });
  },

  closeAIConfigModal() {
    this.setData({
      showAIConfigModal: false,
      aiConfigLoading: false,
      aiConfigDraftResult: null
    });
  },

  onAIConfigDraftInput(e) {
    this.setData({ aiConfigDraftPrompt: e.detail.value });
  },

  async startGenerateAIConfig() {
    const prompt = String(this.data.aiConfigDraftPrompt || "").trim();
    if (!prompt) {
      wx.showToast({ title: "请先输入描述", icon: "none" });
      return;
    }
    if (this.data.aiConfigLoading) return;
    this.setData({ aiConfigLoading: true });
    wx.showLoading({ title: "AI生成配置中...", mask: true });
    try {
      const data = await generateConfigByAI(prompt);
      const bag = APP_CONFIG.baseBags.find((item) => item.id === data.bagTypeId);
      const color = APP_CONFIG.colors.find((item) => item.id === data.colorId);
      const allAcc = [...APP_CONFIG.accessories.functional, ...APP_CONFIG.accessories.decorative];
      const names = (data.accessoryIds || [])
        .map((id) => { const found = allAcc.find((x) => x.id === id); return found ? found.name : id; })
        .filter(Boolean);
      this.setData({
        aiConfigDraftResult: data,
        aiConfigDraftView: {
          bagTypeName: bag ? bag.name : "—",
          colorName: color ? color.name : "—",
          accessoryNames: names.length ? names.join("、") : "无"
        }
      });
      wx.showToast({ title: "已生成方案", icon: "success" });
    } finally {
      wx.hideLoading();
      this.setData({ aiConfigLoading: false });
    }
  },

  applyAIConfigDraft() {
    const data = this.data.aiConfigDraftResult;
    if (!data) {
      wx.showToast({ title: "请先生成方案", icon: "none" });
      return;
    }
    this.setData(
      {
        selectedBagTypeId: data.bagTypeId || this.data.selectedBagTypeId,
        selectedColorId: data.colorId || this.data.selectedColorId,
        selectedAccessoryIds: data.accessoryIds || this.data.selectedAccessoryIds,
        hasAIGeneratedConfig: true,
        showAIConfigModal: false
      },
      () => {
        this.syncPreviewFields();
        this.updatePrice();
      }
    );
    wx.showToast({ title: "配置已应用", icon: "success" });
  },

  handleAIPattern() {
    this.setData({
      showAIPatternModal: true,
      aiPatternDraftResult: null
    });
  },

  closeAIPatternModal() {
    this.setData({
      showAIPatternModal: false,
      aiPatternLoading: false,
      aiPatternDraftResult: null
    });
  },

  onAIPatternDraftInput(e) {
    this.setData({ aiPatternDraftPrompt: e.detail.value });
  },

  async startGenerateAIPattern() {
    const prompt = String(this.data.aiPatternDraftPrompt || "").trim();
    if (!prompt) {
      wx.showToast({ title: "请先输入描述", icon: "none" });
      return;
    }
    if (this.data.aiPatternLoading) return;
    this.setData({ aiPatternLoading: true });
    wx.showLoading({ title: "AI生成图案中...", mask: true });
    try {
      const data = await generatePatternByAI(prompt);
      this.setData({
        aiPatternDraftResult: { imageUrl: data.imageUrl, prompt, provider: data.provider || "unknown" }
      });
      wx.showToast({ title: "图案已生成", icon: "success" });
    } finally {
      wx.hideLoading();
      this.setData({ aiPatternLoading: false });
    }
  },

  applyAIPatternDraft() {
    const draft = this.data.aiPatternDraftResult;
    if (!draft) {
      wx.showToast({ title: "请先生成图案", icon: "none" });
      return;
    }
    this.setData({
      aiPattern: draft,
      showAIPatternModal: false
    });
    this.updatePrice();
    wx.showToast({ title: "图案已应用", icon: "success" });
  },

  async addToCart() {
    if (!this.data.selectedBagTypeId || !this.data.selectedColorId) {
      wx.showToast({ title: "请先完成包型和颜色选择", icon: "none" });
      return;
    }
    const { request } = require("../../utils/request");
    const designSnapshot = {
      bagTypeId: this.data.selectedBagTypeId,
      colorId: this.data.selectedColorId,
      accessoryIds: this.data.selectedAccessoryIds,
      aiPattern: this.data.aiPattern,
      hasAIGeneratedConfig: this.data.hasAIGeneratedConfig,
      totalPrice: this.data.totalPrice
    };
    try {
      await request({
        url: "/cart",
        method: "POST",
        data: {
          goodsId: 999,
          quantity: 1,
          designSnapshot: designSnapshot
        }
      });
      wx.showToast({ title: "已加入购物车", icon: "success" });
    } catch (err) {
      // toast already shown by request.js
    }
  },

  updatePrice() {
    const total = calculateTotal({
      bagTypeId: this.data.selectedBagTypeId,
      accessoryIds: this.data.selectedAccessoryIds,
      hasAIGeneratedConfig: this.data.hasAIGeneratedConfig,
      hasAIPattern: !!this.data.aiPattern
    });
    this.setData({ totalPrice: total });
  },

  syncPreviewFields() {
    const bag = APP_CONFIG.baseBags.find((item) => item.id === this.data.selectedBagTypeId);
    const color = APP_CONFIG.colors.find((item) => item.id === this.data.selectedColorId);
    this.setData({
      selectedBagTypeName: bag ? bag.name : "请选择包型",
      previewColorHex: color ? color.hex : "#E5E7EB",
      selectedAccessoryMap: this.buildAccessoryMap(this.data.selectedAccessoryIds)
    });
  },

  buildAccessoryMap(ids = []) {
    const map = {};
    ids.forEach((id) => {
      map[id] = true;
    });
    return map;
  },

  onPublishToggle(e) {
    const on = !!e.detail.value;
    this.setData({ publishToCommunity: on });
    if (on && !this.data.publishTitle) {
      this.setData({ publishTitle: "我的作品" });
    }
  },

  onTitleInput(e) {
    this.setData({ publishTitle: e.detail.value });
  },

  onOpenSourceChange(e) {
    const v = String(e.detail.value);
    this.setData({ publishOpenSource: v === "1" });
  },

  async publishCase() {
    if (!this.data.selectedBagTypeId || !this.data.selectedColorId) {
      wx.showToast({ title: "请先完成包型和颜色选择", icon: "none" });
      return;
    }
    const title = String(this.data.publishTitle || "").trim();
    if (!title) {
      wx.showToast({ title: "请输入作品标题", icon: "none" });
      return;
    }
    const { request } = require("../../utils/request");
    const color = APP_CONFIG.colors.find((x) => x.id === this.data.selectedColorId);
    const previewHex = color ? color.hex : "#E5E7EB";
    try {
      await request({
        url: "/community/posts",
        method: "POST",
        data: {
          title,
          bagTypeId: this.data.selectedBagTypeId,
          colorId: this.data.selectedColorId,
          accessoryIds: this.data.selectedAccessoryIds,
          previewHex,
          openSource: !!this.data.publishOpenSource
        }
      });
      wx.showToast({ title: "已发布到社区", icon: "success" });
      this.setData({ publishToCommunity: false });
    } catch (err) {
      // toast by request.js
    }
  }
});
