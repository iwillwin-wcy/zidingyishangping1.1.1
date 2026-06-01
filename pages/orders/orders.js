const { get } = require("../../utils/request");
const { toYuan } = require("../../utils/price");

function filterOrders(list, tab) {
  if (tab === "pending") return list.filter((item) => item.status === "pending");
  if (tab === "completed") return list.filter((item) => item.status === "completed" || item.status === "paid");
  return list;
}

Page({
  data: {
    tab: "all",
    orders: [],
    displayOrders: [],
    loading: false
  },

  onLoad(options) {
    const tab = options && options.tab ? options.tab : "all";
    this.setData({ tab });
  },

  onShow() {
    this.refresh();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ tab }, () => this.applyFilter());
  },

  async refresh() {
    this.setData({ loading: true });
    try {
      const orders = await get("/orders");
      const decorated = (orders || []).map((o) => ({
        id: o.id,
        amount: o.amount,
        amountText: `¥${toYuan(o.amount)}`,
        status: o.status,
        statusText: o.status === "pending" ? "待付款" : o.status === "paid" ? "已完成" : o.status,
        itemCount: o.itemCount || 0,
        createdAt: o.createdAt || "",
        createdAtText: o.createdAt ? new Date(o.createdAt).toLocaleString() : ""
      }));
      this.setData({ orders: decorated });
      this.applyFilter();
    } catch (err) {
      this.setData({ orders: [] });
      this.applyFilter();
    } finally {
      this.setData({ loading: false });
    }
  },

  applyFilter() {
    this.setData({
      displayOrders: filterOrders(this.data.orders, this.data.tab)
    });
  }
});
