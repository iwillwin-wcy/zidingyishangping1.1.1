// 创作者社区：列表流 + 详情态，API 驱动
const APP_CONFIG = require("../../config/app-config");
const { request, get, post } = require("../../utils/request");

const STORAGE_KEYS = {
  authInbox: "authInbox",
  authOutbox: "authOutbox"
};

function accessoryNames(ids) {
  const all = [...APP_CONFIG.accessories.functional, ...APP_CONFIG.accessories.decorative];
  return (ids || []).map((id) => { const a = all.find(x => x.id === id); return a ? a.name : id; }).filter(Boolean);
}

function getName(list, id) {
  const f = list.find(x => x.id === id);
  return f ? f.name : "—";
}

function pushAuthMessage(key, msg) {
  const list = wx.getStorageSync(key) || [];
  list.unshift(msg);
  wx.setStorageSync(key, list);
}

Page({
  data: {
    mode: "list",
    caseList: [],
    currentCase: null,
    commentList: [],
    commentDraft: "",
    loading: false
  },

  onLoad(options) {
    const id = options && options.id ? String(options.id) : "";
    if (id) {
      this.openDetail(id);
    } else {
      this.refreshList();
    }
  },

  onShow() {
    if (this.data.mode === "list") this.refreshList();
    if (this.data.mode === "detail" && this.data.currentCase) {
      this.openDetail(this.data.currentCase.id, { keepDraft: true });
    }
  },

  onPullDownRefresh() {
    this.refreshList().then(() => wx.stopPullDownRefresh());
  },

  async refreshList() {
    this.setData({ loading: true });
    try {
      const list = await request({ url: "/community/posts", showError: false });
      const view = (list || []).map(c => ({
        ...c,
        id: c.id,
        title: c.title,
        bagTypeId: c.bag_type_id,
        colorId: c.color_id,
        accessoryIds: typeof c.accessory_ids === 'string' ? JSON.parse(c.accessory_ids) : (c.accessory_ids || []),
        previewHex: c.preview_hex,
        openSource: !!c.open_source,
        authorId: c.openid,
        authorName: c.authorName || "创作者",
        liked: !!c.liked,
        likeCount: c.like_count || 0,
        commentCount: c.comment_count || 0,
        bagTypeName: getName(APP_CONFIG.baseBags, c.bag_type_id),
        colorName: getName(APP_CONFIG.colors, c.color_id),
        accessoryCount: (typeof c.accessory_ids === 'string' ? JSON.parse(c.accessory_ids) : (c.accessory_ids || [])).length,
        createdAt: c.created_at || ""
      }));
      this.setData({ caseList: view, mode: "list" });
    } catch (err) {
      this.setData({ caseList: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/community/community?id=${id}` });
  },

  goDetailComment(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/community/community?id=${id}&focusComment=1` });
  },

  async openDetail(id, opt = {}) {
    try {
      const c = await get(`/community/posts/${id}`);
      if (!c) { this.backToList(); return; }
      const comments = await get(`/community/posts/${id}/comments`);
      const accIds = typeof c.accessory_ids === 'string' ? JSON.parse(c.accessory_ids) : (c.accessory_ids || []);
      const names = accessoryNames(accIds);
      const currentCase = {
        ...c,
        id: c.id,
        title: c.title,
        bagTypeId: c.bag_type_id,
        colorId: c.color_id,
        accessoryIds: accIds,
        previewHex: c.preview_hex,
        openSource: !!c.open_source,
        authorId: c.openid,
        authorName: c.authorName || "创作者",
        liked: !!c.liked,
        likeCount: c.like_count || 0,
        commentCount: c.comment_count || 0,
        bagTypeName: getName(APP_CONFIG.baseBags, c.bag_type_id),
        colorName: getName(APP_CONFIG.colors, c.color_id),
        accessoryNames: names.length ? names.join("、") : "无"
      };
      this.setData({
        mode: "detail",
        currentCase,
        commentList: comments || [],
        commentDraft: opt.keepDraft ? this.data.commentDraft : ""
      });
    } catch (err) {
      wx.showToast({ title: "帖子不存在", icon: "none" });
      this.backToList();
    }
  },

  backToList() {
    wx.navigateBack({ delta: 1, fail: () => this.refreshList() });
  },

  noop() {},

  async toggleLike(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    await this.toggleLikeById(id);
  },

  async toggleLikeCurrent() {
    const c = this.data.currentCase;
    if (!c) return;
    await this.toggleLikeById(c.id, { syncCurrent: true });
  },

  async toggleLikeById(id, opt = {}) {
    try {
      const result = await post(`/community/posts/${id}/like`);
      if (this.data.mode === "list") this.refreshList();
      if (opt.syncCurrent) this.openDetail(id, { keepDraft: true });
    } catch (err) { /* handled */ }
  },

  onCommentInput(e) {
    this.setData({ commentDraft: e.detail.value });
  },

  async submitComment() {
    const c = this.data.currentCase;
    if (!c) return;
    const content = String(this.data.commentDraft || "").trim();
    if (!content) {
      wx.showToast({ title: "请输入评论内容", icon: "none" });
      return;
    }
    try {
      await post(`/community/posts/${c.id}/comments`, { content });
      this.setData({ commentDraft: "" });
      this.openDetail(c.id, { keepDraft: true });
    } catch (err) { /* handled */ }
  },

  tapPrimaryAction(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    const c = this.data.caseList.find(x => x.id === id);
    if (!c) return;
    if (c.openSource) this.applyToDIY(c);
    else this.requestAuth(c);
  },

  tapDetailPrimary() {
    const c = this.data.currentCase;
    if (!c) return;
    if (c.openSource) this.applyToDIY(c);
    else this.requestAuth(c);
  },

  applyToDIY(c) {
    const app = getApp();
    app.globalData.currentDesign = {
      bagTypeId: c.bagTypeId,
      colorId: c.colorId,
      accessoryIds: c.accessoryIds || [],
      aiPattern: null,
      fromAIConfig: false
    };
    wx.navigateTo({ url: "/pages/diy/diy?from=community" });
  },

  requestAuth(c) {
    const app = getApp();
    const user = app.globalData.userSession || {};
    const msg = {
      id: `auth_${Date.now()}`,
      caseId: c.id,
      caseTitle: c.title,
      fromUserId: user.openid || "",
      fromUserName: user.nickName || "用户",
      toAuthorId: c.authorId,
      toAuthorName: c.authorName,
      createdAt: new Date().toLocaleString(),
      status: "pending"
    };
    pushAuthMessage(STORAGE_KEYS.authOutbox, msg);
    pushAuthMessage(STORAGE_KEYS.authInbox, msg);
    wx.showToast({ title: "已提交授权申请", icon: "success" });
  }
});
