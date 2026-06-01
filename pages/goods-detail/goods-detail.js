const { GOODS_LIST, toMallCartItem } = require("../../config/goods");
const { toYuan, toYuanNum } = require("../../utils/price");
const { request } = require("../../utils/request");
const { safeImageUrl } = require("../../utils/image");

Page({
  data: {
    goods: null,
    loading: true,
    errorMsg: ""
  },

  async onLoad(options) {
    const id = options && options.id ? options.id : "";
    await this.loadGoodsDetail(id);
  },

  // API 优先，失败回退静态 GOODS_LIST
  async loadGoodsDetail(id) {
    if (!id) {
      this.setData({ goods: null, loading: false, errorMsg: "缺少商品ID" });
      return;
    }
    this.setData({ loading: true, errorMsg: "" });
    try {
      const g = await request({ url: `/goods/${id}` });
      const cover = safeImageUrl(g.cover);
      this.setData({
        goods: {
          id: g.id,
          name: g.name,
          price: g.price,
          priceYuan: toYuan(g.price),
          priceText: `¥${toYuan(g.price)}`,
          cover,
          imageUrl: cover,
          categoryId: g.categoryId,
          stock: g.stock,
          summary: g.summary,
          detailHtml: g.detailHtml || "",
          source: "api"
        },
        loading: false
      });
    } catch (err) {
      // 回退静态数据
      const fallback = GOODS_LIST.find((item) => String(item.id) === String(id));
      if (fallback) {
        this.setData({
          goods: {
            ...fallback,
            priceYuan: fallback.price.toFixed(2),
            priceText: `¥${fallback.price.toFixed(2)}`,
            imageUrl: safeImageUrl(fallback.imageUrl),
            source: "static"
          },
          loading: false
        });
      } else {
        this.setData({
          goods: null,
          loading: false,
          errorMsg: "商品不存在或已下架"
        });
      }
    }
  },

  async addToCart() {
    const goods = this.data.goods;
    if (!goods) return;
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

  buyNow() {
    const goods = this.data.goods;
    if (!goods) return;
    const app = getApp();
    const priceYuan = goods.priceYuan || toYuan(goods.price) || goods.price;
    app.globalData.checkoutDraft = {
      items: [{
        goodsId: goods.id,
        goodsName: goods.name,
        totalPrice: Number(priceYuan),
        quantity: 1,
        cover: goods.imageUrl || goods.cover
      }],
      totalAmount: Number(priceYuan),
      itemCount: 1,
      createdAt: Date.now()
    };
    wx.navigateTo({ url: "/pages/order-confirm/order-confirm" });
  }
});

