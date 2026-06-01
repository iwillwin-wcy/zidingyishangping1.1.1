const { GOODS_LIST, toMallCartItem } = require("../../config/goods");

Page({
  data: {
    goods: {}
  },

  onLoad(options) {
    const id = options && options.id ? options.id : "";
    const goods = GOODS_LIST.find((item) => item.id === id) || GOODS_LIST[0];
    this.setData({ goods });
  },

  async addToCart() {
    const { request } = require("../../utils/request");
    try {
      await request({
        url: "/cart",
        method: "POST",
        data: { goodsId: this.data.goods.id, quantity: 1 }
      });
      wx.showToast({ title: "已加入购物车", icon: "success" });
    } catch (err) {
      // toast already shown by request.js
    }
  },

  buyNow() {
    const item = toMallCartItem(this.data.goods);
    getApp().globalData.checkoutDraft = {
      items: [{ goodsId: this.data.goods.id, goodsName: this.data.goods.name, totalPrice: this.data.goods.priceYuan || this.data.goods.price, quantity: 1 }],
      totalAmount: this.data.goods.priceYuan || this.data.goods.price,
      itemCount: 1,
      createdAt: Date.now()
    };
    wx.navigateTo({ url: "/pages/order-confirm/order-confirm" });
  }
});

