const { request } = require("../../utils/request");
const { toYuan } = require("../../utils/price");

Page({
  data: {
    orderId: "",
    amount: 0,
    amountText: "¥0.00",
    mockMode: true,
    paying: false
  },

  onLoad(options) {
    const orderId = options && options.orderId ? options.orderId : "";
    const amount = Number(options && options.amount ? options.amount : 0);
    this.setData({
      orderId,
      amount,
      amountText: `¥${toYuan(amount)}`
    });
  },

  // ── 获取支付参数并调起支付 ──
  async payNow() {
    if (this.data.paying) return;
    this.setData({ paying: true });

    try {
      // 1. 调用后端预支付接口
      const data = await request({
        url: `/payment/prepay/${this.data.orderId}`,
        method: "POST"
      });

      const params = data.paymentParams;
      const mockMode = data.mockMode;

      if (mockMode) {
        // Mock 模式：直接模拟支付成功
        wx.showModal({
          title: "Mock 支付",
          content: "当前为 Mock 支付模式（需配置微信商户信息才能真实支付）。点击确定模拟支付成功。",
          confirmColor: "#111827",
          success: (res) => {
            if (res.confirm) {
              wx.showToast({ title: "支付成功(Mock)", icon: "success" });
              setTimeout(() => {
                wx.redirectTo({ url: "/pages/orders/orders?tab=completed" });
              }, 350);
            }
          }
        });
      } else {
        // 真实支付：调起微信支付
        wx.requestPayment({
          timeStamp: params.timeStamp,
          nonceStr: params.nonceStr,
          package: params.package,
          signType: params.signType || 'RSA',
          paySign: params.paySign || '',
          success: () => {
            wx.showToast({ title: "支付成功", icon: "success" });
            setTimeout(() => {
              wx.redirectTo({ url: "/pages/orders/orders?tab=completed" });
            }, 350);
          },
          fail: (err) => {
            if (err.errMsg.includes('cancel')) {
              wx.showToast({ title: "已取消支付", icon: "none" });
            } else {
              wx.showToast({ title: "支付失败", icon: "none" });
            }
          }
        });
      }
    } catch (err) {
      // toast handled by request.js
    } finally {
      this.setData({ paying: false });
    }
  }
});
