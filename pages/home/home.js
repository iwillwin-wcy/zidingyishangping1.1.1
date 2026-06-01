// 首页：Banner、品牌区、DIY入口、热门案例（详情一键应用至 DIY）
const APP_CONFIG = require("../../config/app-config");
const { request } = require("../../utils/request");
const { safeImageUrl } = require("../../utils/image");

function accessoryNames(config, ids) {
  const all = [...config.accessories.functional, ...config.accessories.decorative];
  return (ids || []).map((id) => {
    const a = all.find((x) => x.id === id);
    return a ? a.name : id;
  });
}

function buildHotCases(config) {
  const titles = [
    "素轨通勤",
    "浅山漫游",
    "夜航书包",
    "雾岸随心",
    "枫序街头",
    "静坐对白",
    "风物手账",
    "半糖午后",
    "北辰轻履",
    "宣纸行云"
  ];
  const bags = config.baseBags;
  const colors = config.colors;
  const f = config.accessories.functional;
  const d = config.accessories.decorative;
  return titles.map((title, i) => {
    const bag = bags[i % bags.length];
    const color = colors[i % colors.length];
    const ids = [f[i % f.length].id, d[i % d.length].id];
    return {
      id: `hot_${i}`,
      title,
      bagTypeId: bag.id,
      colorId: color.id,
      accessoryIds: ids,
      previewHex: color.hex
    };
  });
}

function formatPriceFenToYuan(priceFen) {
  const n = Number(priceFen || 0);
  return (n / 100).toFixed(2);
}

Page({
  data: {
    brand: APP_CONFIG.brand,
    brandPhilosophy: "以匠心与克制，重塑日常背负的美学。",
    brandStory: "曜行诞生于对都市行走的思考，每一件都可由你定义。",
    banners: [
      { c1: "#1c1917", c2: "#44403c" },
      { c1: "#e7e5e4", c2: "#78716c" },
      { c1: "#1e1b4b", c2: "#6366f1" },
      { c1: "#0f172a", c2: "#334155" }
    ],
    hotCases: [],
    caseCurrent: 0,
    showCaseDetail: false,
    detailCase: null,
    detailParamRows: [],
    goodsList: [],
    goodsLoading: false,
    goodsError: "",
    goodsEmpty: false
  },

  onLoad() {
    this.setData({ hotCases: buildHotCases(APP_CONFIG) });
    this.loadGoodsList();
  },

  // ======================
  // 已修改：连接你的本地后端接口
  // ======================
  async loadGoodsList() {
    this.setData({ goodsLoading: true, goodsError: "" });
    try {
      const goodsList = await request({ url: "/goods" });

      const normalized = Array.isArray(goodsList)
        ? goodsList.map((item) => ({
            ...item,
            cover: safeImageUrl(item.cover),
            priceText: formatPriceFenToYuan(item.price),
            summaryText: item.summary || "暂无描述"
          }))
        : [];

      this.setData({ goodsList: normalized, goodsEmpty: normalized.length === 0 });
    } catch (err) {
      console.error("加载商品失败", err);
    } finally {
      this.setData({ goodsLoading: false });
    }
  },

  goDIY() {
    wx.navigateTo({ url: "/pages/diy/diy" });
  },

  goMoreCases() {
    wx.navigateTo({ url: "/pages/community/community" });
  },

  onCaseSwiperChange(e) {
    const caseCurrent = Number(e.detail.current || 0);
    this.setData({ caseCurrent });
  },

  openCaseDetail(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.hotCases.find((c) => c.id === id);
    if (!item) return;
    const bag = APP_CONFIG.baseBags.find((b) => b.id === item.bagTypeId);
    const color = APP_CONFIG.colors.find((c) => c.id === item.colorId);
    const names = accessoryNames(APP_CONFIG, item.accessoryIds);
    const detailParamRows = [
      { label: "包型", value: bag ? bag.name : "—" },
      { label: "颜色", value: color ? color.name : "—" },
      { label: "配件", value: names.length ? names.join("、") : "无" }
    ];
    this.setData({
      showCaseDetail: true,
      detailCase: item,
      detailParamRows
    });
  },

  closeCaseDetail() {
    this.setData({ showCaseDetail: false, detailCase: null, detailParamRows: [] });
  },

  noop() {},

  applyCaseToDIY() {
    const c = this.data.detailCase;
    if (!c) return;
    const app = getApp();
    app.globalData.currentDesign = {
      bagTypeId: c.bagTypeId,
      colorId: c.colorId,
      accessoryIds: c.accessoryIds || [],
      aiPattern: null,
      fromAIConfig: false
    };
    this.closeCaseDetail();
    wx.navigateTo({ url: "/pages/diy/diy" });
  }
})