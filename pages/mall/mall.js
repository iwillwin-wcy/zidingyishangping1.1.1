const { GOODS_LIST } = require("../../config/goods");
const { get } = require("../../utils/request");
const { toYuan } = require("../../utils/price");
const { safeImageUrl } = require("../../utils/image");

Page({
  data: {
    keyword: "",
    activeCategory: "all",
    categories: [
      { id: "all", name: "全部" },
      { id: "1", name: "经典背包" },
      { id: "2", name: "品牌周边" }
    ],
    goodsList: [],
    displayList: [],
    isEmpty: false,
    loading: false
  },

  async onLoad() {
    await this.loadGoods();
    this.refreshCategoryUI();
    this.applyFilter();
  },

  async loadGoods() {
    this.setData({ loading: true });
    try {
      const list = await get("/goods");
      const normalized = (list || []).map((g) => {
        const img = safeImageUrl(g.cover);
        const priceYuan = toYuan(g.price);
        return {
          id: g.id,
          name: g.name,
          price: priceYuan,
          priceYuan,
          priceText: `¥${priceYuan}`,
          cover: img,
          imageUrl: img,
          category: String(g.categoryId || ""),
          categoryId: g.categoryId,
          stock: g.stock,
          summary: g.summary
        };
      });
      this.setData({ goodsList: normalized });
    } catch (err) {
      // 兜底：使用本地静态商品
      const fallback = GOODS_LIST.map((g) => ({
        ...g,
        imageUrl: safeImageUrl(g.imageUrl),
        priceYuan: g.price.toFixed(2),
        priceText: `¥${g.price.toFixed(2)}`
      }));
      this.setData({ goodsList: fallback });
    } finally {
      this.setData({ loading: false });
    }
  },

  noop() {},

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value }, () => this.applyFilter());
  },

  switchCategory(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ activeCategory: id }, () => {
      this.refreshCategoryUI();
      this.applyFilter();
    });
  },

  refreshCategoryUI() {
    const categories = this.data.categories.map((item) => ({
      ...item,
      activeClass: item.id === this.data.activeCategory ? "category-item--on" : ""
    }));
    this.setData({ categories });
  },

  applyFilter() {
    const keyword = String(this.data.keyword || "").trim();
    const active = this.data.activeCategory;
    const list = this.data.goodsList.filter((item) => {
      if (active !== "all") {
        const cat = String(item.category || "");
        if (cat !== active) return false;
      }
      if (!keyword) return true;
      return (item.name || "").includes(keyword);
    });
    this.setData({ displayList: list, isEmpty: list.length === 0 });
  },

  findGoodsById(id) {
    return this.data.goodsList.find((item) => item.id === id);
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/goods-detail/goods-detail?id=${id}` });
  },

  async addToCart(e) {
    const id = e.currentTarget.dataset.id;
    const goods = this.findGoodsById(id);
    if (!goods) return;
    const { request } = require("../../utils/request");
    try {
      await request({
        url: "/cart",
        method: "POST",
        data: { goodsId: goods.id, quantity: 1 }
      });
      wx.showToast({ title: "已加入购物车", icon: "success" });
    } catch (err) {
      // toast already shown by request.js
    }
  },

  buyNow(e) {
    const id = e.currentTarget.dataset.id;
    const goods = this.findGoodsById(id);
    if (!goods) return;
    getApp().globalData.checkoutDraft = {
      items: [{ goodsId: goods.id, goodsName: goods.name, totalPrice: goods.priceYuan || goods.price / 100, quantity: 1 }],
      totalAmount: goods.priceYuan || goods.price / 100,
      itemCount: 1,
      createdAt: Date.now()
    };
    wx.navigateTo({ url: "/pages/order-confirm/order-confirm" });
  }
});

