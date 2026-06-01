const APP_CONFIG = require("../../config/app-config");
const { request, get, post, put, del } = require("../../utils/request");
const { safeImageUrl } = require("../../utils/image");
const { ensureToken } = require("../../utils/auth");

function getNameById(list, id, key = "name") {
  const found = list.find((item) => item.id === id);
  return found ? found[key] : "-";
}

function buildPreview(item) {
  if (item.imageUrl) return item.previewHex || "#E5E7EB";
  if (item.cover) return "#E5E7EB";
  const color = APP_CONFIG.colors.find((x) => x.id === item.colorId);
  return color ? color.hex : "#E5E7EB";
}

function decorateItem(item) {
  const snap = item.designSnapshot || {};
  const isDIY = item.goodsId === 999;
  const totalPrice = isDIY ? (snap.totalPrice || 0) : (item.price || 0) / 100;
  return {
    ...item,
    id: item.goodsId,
    totalPrice,
    count: item.quantity || 1,
    checked: true,
    isDIY,
    source: isDIY ? "diy" : "mall",
    goodsName: isDIY ? "DIY定制双肩包" : item.name,
    bagTypeId: snap.bagTypeId || "",
    colorId: snap.colorId || "",
    accessoryIds: snap.accessoryIds || [],
    aiPattern: snap.aiPattern || null,
    hasAIGeneratedConfig: snap.hasAIGeneratedConfig || false,
    previewHex: buildPreview(item),
    imageUrl: safeImageUrl(item.cover || item.imageUrl),
    checkedClass: "check-dot--on",
    checkedMark: "✓",
    bagTypeName: getNameById(APP_CONFIG.baseBags, snap.bagTypeId),
    colorName: getNameById(APP_CONFIG.colors, snap.colorId),
    displayName: isDIY
      ? `定制背包 · ${getNameById(APP_CONFIG.baseBags, snap.bagTypeId)} · ${getNameById(APP_CONFIG.colors, snap.colorId)}`
      : item.name,
    displayDesc: isDIY
      ? `配件 ${(snap.accessoryIds || []).length} 个 · AI图案 ${snap.aiPattern ? "已应用" : "未应用"}`
      : item.summary || ""
  };
}

Page({
  data: {
    cartList: [],
    grandTotal: 0,
    checkedCount: 0,
    allChecked: false,
    editMode: false,
    hasCartItems: false,
    editModeText: "编辑",
    barLabel: "合计",
    barValue: "¥0",
    actionBtnClass: "cart-bar__btn cart-bar__btn--off",
    actionBtnText: "结算",
    actionDisabled: true,
    allCheckedClass: "",
    allCheckedMark: "",
    showEmpty: true,
    showList: false,
    showCheckoutBtn: true,
    loading: false
  },

  noop() {},

  async onShow() {
    await this.loadCart();
  },

  async loadCart() {
    this.setData({ loading: true });
    try {
      await ensureToken();
      const list = await this.fetchCartList();
      const decorated = (list || []).map(decorateItem);
      this.setData({ cartList: decorated });
    } catch (err) {
      this.setData({ cartList: [] });
    } finally {
      this.setData({ loading: false });
      this.recalcSummary();
    }
  },

  async fetchCartList(retry = true) {
    try {
      return await request({ url: "/cart", method: "GET", showError: false });
    } catch (err) {
      const unauthorized = err.statusCode === 401 || err.code === 401;
      if (retry && unauthorized) {
        await ensureToken(true);
        return this.fetchCartList(false);
      }
      throw err;
    }
  },

  async addCount(e) {
    const goodsId = e.currentTarget.dataset.id;
    const item = this.data.cartList.find((x) => x.goodsId === goodsId);
    if (!item) return;
    const newQty = (item.quantity || 1) + 1;
    try {
      await put(`/cart/${goodsId}`, { quantity: newQty });
      item.quantity = newQty;
      this.setData({ cartList: [...this.data.cartList] });
      this.recalcSummary();
    } catch (err) { /* handled by request.js toast */ }
  },

  async minusCount(e) {
    const goodsId = e.currentTarget.dataset.id;
    const item = this.data.cartList.find((x) => x.goodsId === goodsId);
    if (!item || (item.quantity || 1) <= 1) return;
    const newQty = item.quantity - 1;
    try {
      await put(`/cart/${goodsId}`, { quantity: newQty });
      item.quantity = newQty;
      this.setData({ cartList: [...this.data.cartList] });
      this.recalcSummary();
    } catch (err) { /* handled by request.js toast */ }
  },

  toggleCheck(e) {
    const goodsId = e.currentTarget.dataset.id;
    const list = this.data.cartList.map((item) => {
      if (item.goodsId === goodsId) item.checked = !item.checked;
      return item;
    });
    this.setData({ cartList: list });
    this.recalcSummary();
  },

  toggleAll() {
    const target = !this.data.allChecked;
    const list = this.data.cartList.map((item) => ({ ...item, checked: target }));
    this.setData({ cartList: list });
    this.recalcSummary();
  },

  toggleEditMode() {
    this.setData({ editMode: !this.data.editMode });
    this.recalcSummary();
  },

  async removeItem(e) {
    const goodsId = e.currentTarget.dataset.id;
    try {
      await del(`/cart/${goodsId}`);
      const list = this.data.cartList.filter((item) => item.goodsId !== goodsId);
      this.setData({ cartList: list });
      this.recalcSummary();
    } catch (err) { /* handled */ }
  },

  async batchDelete() {
    const checkedItems = this.data.cartList.filter((item) => item.checked);
    if (!checkedItems.length) {
      wx.showToast({ title: "请选择商品", icon: "none" });
      return;
    }
    wx.showModal({
      title: "删除商品",
      content: `确认删除已选中的 ${checkedItems.length} 件商品吗？`,
      confirmColor: "#111827",
      success: async (res) => {
        if (!res.confirm) return;
        for (const item of checkedItems) {
          try { await del(`/cart/${item.goodsId}`); } catch (e) { /* continue */ }
        }
        await this.loadCart();
      }
    });
  },

  checkout() {
    const selected = this.data.cartList.filter((item) => item.checked);
    if (!selected.length) {
      wx.showToast({ title: "请先选择商品", icon: "none" });
      return;
    }
    getApp().globalData.checkoutDraft = {
      items: selected,
      totalAmount: this.data.grandTotal,
      itemCount: this.data.checkedCount,
      createdAt: Date.now()
    };
    wx.navigateTo({ url: "/pages/order-confirm/order-confirm" });
  },

  recalcSummary() {
    const checkedList = this.data.cartList.filter((item) => item.checked);
    const total = checkedList.reduce((sum, item) => sum + (item.totalPrice || 0) * (item.quantity || 1), 0);
    const hasCartItems = this.data.cartList.length > 0;
    const checkedCount = checkedList.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const allChecked = hasCartItems && checkedList.length === this.data.cartList.length;
    const editModeText = this.data.editMode ? "完成" : "编辑";
    const barLabel = this.data.editMode ? "已选商品" : "合计";
    const barValue = this.data.editMode ? `${checkedCount} 件` : `¥${Number(total.toFixed(2))}`;
    const actionDisabled = checkedCount === 0;
    const actionBtnText = this.data.editMode ? "批量删除" : "结算";
    let actionBtnClass = "cart-bar__btn cart-bar__btn--off";
    if (!actionDisabled) {
      actionBtnClass = this.data.editMode
        ? "cart-bar__btn cart-bar__btn--danger"
        : "cart-bar__btn cart-bar__btn--on";
    }

    const nextList = this.data.cartList.map((item) => ({
      ...item,
      checkedClass: item.checked ? "check-dot--on" : "",
      checkedMark: item.checked ? "✓" : ""
    }));
    const allCheckedClass = allChecked ? "check-dot--on" : "";
    const allCheckedMark = allChecked ? "✓" : "";
    const showEmpty = !hasCartItems;
    const showList = hasCartItems;
    const showCheckoutBtn = !this.data.editMode;

    this.setData({
      cartList: nextList,
      grandTotal: Number(total.toFixed(2)),
      checkedCount,
      allChecked,
      hasCartItems,
      editModeText,
      barLabel,
      barValue,
      actionBtnClass,
      actionBtnText,
      actionDisabled,
      allCheckedClass,
      allCheckedMark,
      showEmpty,
      showList,
      showCheckoutBtn
    });
  }
});
