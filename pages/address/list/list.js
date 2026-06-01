const { get, post, put, del } = require("../../../utils/request");

Page({
  data: {
    addresses: [],
    loading: false,
    showForm: false,
    editingId: null,
    form: { receiver: "", phone: "", province: "", city: "", district: "", detail: "", isDefault: false },
    selectedId: null
  },

  onLoad(options) {
    // 若调用方传入已选地址 id，记录
    if (options && options.selectedId) {
      this.setData({ selectedId: Number(options.selectedId) });
    }
  },

  onShow() {
    this.loadAddresses();
  },

  async loadAddresses() {
    this.setData({ loading: true });
    try {
      const list = await get("/user/addresses");
      this.setData({ addresses: list || [] });
    } catch (err) {
      this.setData({ addresses: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  // ── 选择地址 → 返回上一页 ──
  selectAddress(e) {
    const id = e.currentTarget.dataset.id;
    const addr = this.data.addresses.find((a) => a.id === id);
    if (!addr) return;
    // 通过 eventChannel 或直接 set 上一页数据
    const pages = getCurrentPages();
    const prev = pages[pages.length - 2];
    if (prev) {
      prev.setData({
        selectedAddress: addr,
        selectedAddressId: addr.id
      });
    }
    wx.navigateBack({ delta: 1 });
  },

  // ── 表单操作 ──
  openAddForm() {
    this.setData({
      showForm: true,
      editingId: null,
      form: { receiver: "", phone: "", province: "", city: "", district: "", detail: "", isDefault: false }
    });
  },

  openEditForm(e) {
    const id = e.currentTarget.dataset.id;
    const addr = this.data.addresses.find((a) => a.id === id);
    if (!addr) return;
    this.setData({
      showForm: true,
      editingId: id,
      form: {
        receiver: addr.receiver || "",
        phone: addr.phone || "",
        province: addr.province || "",
        city: addr.city || "",
        district: addr.district || "",
        detail: addr.detail || "",
        isDefault: !!addr.isDefault
      }
    });
  },

  closeForm() {
    this.setData({ showForm: false, editingId: null });
  },

  onFieldInput(e) {
    const field = e.currentTarget.dataset.field;
    const val = e.detail.value;
    this.setData({ [`form.${field}`]: val });
  },

  toggleDefault() {
    this.setData({ "form.isDefault": !this.data.form.isDefault });
  },

  async submitForm() {
    const f = this.data.form;
    if (!f.receiver || !f.phone || !f.province || !f.city || !f.district || !f.detail) {
      wx.showToast({ title: "请填写完整地址信息", icon: "none" });
      return;
    }
    const body = {
      receiver: f.receiver,
      phone: f.phone,
      province: f.province,
      city: f.city,
      district: f.district,
      detail: f.detail,
      isDefault: f.isDefault
    };

    try {
      if (this.data.editingId) {
        await put(`/user/addresses/${this.data.editingId}`, body);
      } else {
        await post("/user/addresses", body);
      }
      this.closeForm();
      this.loadAddresses();
      wx.showToast({ title: this.data.editingId ? "已更新" : "已添加", icon: "success" });
    } catch (err) {
      // toast by request.js
    }
  },

  async deleteAddress(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: "删除地址",
      content: "确认删除该收货地址？",
      confirmColor: "#E53E3E",
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await del(`/user/addresses/${id}`);
          this.loadAddresses();
          wx.showToast({ title: "已删除", icon: "success" });
        } catch (err) { /* handled */ }
      }
    });
  }
});
