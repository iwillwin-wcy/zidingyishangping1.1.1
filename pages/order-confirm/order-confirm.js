const { request, get } = require("../../utils/request");
const { toYuan } = require("../../utils/price");

Page({
  data: {
    items: [],
    goodsAmount: 0,
    shippingFee: 12,
    payAmount: 0,
    selectedAddress: null,
    selectedAddressId: null,
    addressText: "请选择收货地址",
    submitting: false
  },

  onShow() {
    const app = getApp();
    const draft = app.globalData.checkoutDraft || {};
    const items = Array.isArray(draft.items) ? draft.items : [];
    const goodsAmount = Number(
      items.reduce((sum, item) => sum + (item.totalPrice || 0) * (item.quantity || 1), 0).toFixed(2)
    );

    // 如果已有选中地址，重算 addressText（可能是从地址列表页选完返回）
    let addressText = this.data.addressText;
    if (this.data.selectedAddress) {
      const a = this.data.selectedAddress;
      addressText = `${a.receiver} ${a.phone}  ${a.province}${a.city}${a.district} ${a.detail}`;
    }

    this.setData({
      items,
      goodsAmount,
      payAmount: Number((goodsAmount + this.data.shippingFee).toFixed(2)),
      addressText
    });

    // 仅在首次进入时自动加载默认地址
    if (!this.data.selectedAddressId) {
      this.loadDefaultAddress();
    }
  },

  async loadDefaultAddress() {
    try {
      const list = await get("/user/addresses");
      const def = (list || []).find((a) => a.isDefault) || (list || [])[0];
      if (def) {
        this.setSelectedAddress(def);
      }
    } catch (err) { /* ignore */ }
  },

  setSelectedAddress(addr) {
    this.setData({
      selectedAddress: addr,
      selectedAddressId: addr.id,
      addressText: `${addr.receiver} ${addr.phone}  ${addr.province}${addr.city}${addr.district} ${addr.detail}`
    });
  },

  chooseAddress() {
    wx.navigateTo({ url: `/pages/address/list/list?selectedId=${this.data.selectedAddressId || ""}` });
  },

  async submitOrder() {
    if (!this.data.items.length) {
      wx.showToast({ title: "暂无可提交商品", icon: "none" });
      return;
    }
    if (!this.data.selectedAddressId) {
      wx.showToast({ title: "请选择收货地址", icon: "none" });
      return;
    }
    if (this.data.submitting) return;
    this.setData({ submitting: true });

    try {
      const lines = this.data.items.map((item) => {
        const line = { goodsId: item.goodsId, quantity: item.quantity || 1 };
        if (item.isDIY && item.designSnapshot) {
          line.designSnapshot = item.designSnapshot;
        }
        return line;
      });

      const data = await request({
        url: "/orders",
        method: "POST",
        data: { lines, addressId: this.data.selectedAddressId }
      });

      // 清除草稿
      const app = getApp();
      app.globalData.checkoutDraft = null;
      wx.redirectTo({ url: `/pages/payment/payment?orderId=${data.id}&amount=${data.amount}` });
    } catch (err) {
      // toast handled by request.js
    } finally {
      this.setData({ submitting: false });
    }
  }
});
