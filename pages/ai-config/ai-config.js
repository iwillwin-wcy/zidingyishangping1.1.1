const { generateConfigByAI } = require("../../services/ai");

Page({
  data: {
    userDemand: '',
    needTags: ['通勤上学', '户外徒步', '商务办公', '潮酷个性'],
    styleTags: ['简约清新', '复古国潮', '赛博朋克', '可爱软萌'],
    selectedNeedTagsMap: {},
    selectedStylesMap: {},
    loading: false,
    result: null
  },

  onDemandInput(e) {
    this.setData({ userDemand: e.detail.value });
  },

  toggleTag(e) {
    const { type, value } = e.currentTarget.dataset;
    const key = type === 'need' ? 'selectedNeedTagsMap' : 'selectedStylesMap';
    const map = this.data[key];
    map[value] = !map[value];
    this.setData({ [key]: map });
  },

  async generate() {
    const { userDemand, selectedNeedTagsMap, selectedStylesMap } = this.data;
    if (!userDemand) {
      wx.showToast({ title: '请输入你的需求', icon: 'none' });
      return;
    }

    this.setData({ loading: true, result: null });
    wx.showLoading({ title: 'AI生成中…' });

    try {
      // 拼接用户输入 + 标签选择
      const needs = Object.keys(selectedNeedTagsMap).filter(k => selectedNeedTagsMap[k]);
      const styles = Object.keys(selectedStylesMap).filter(k => selectedStylesMap[k]);
      const tags = [...needs, ...styles].join('、');
      const prompt = tags ? `${userDemand}，偏好：${tags}` : userDemand;

      const result = await generateConfigByAI(prompt);
      this.setData({ result });
      wx.showToast({ title: '生成成功', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: '生成失败，请重试', icon: 'none' });
    } finally {
      wx.hideLoading();
      this.setData({ loading: false });
    }
  },

  applyToDIY() {
    if (!this.data.result) return;
    getApp().globalData.currentDesign = {
      bagTypeId: this.data.result.bagTypeId,
      colorId: this.data.result.colorId,
      accessoryIds: this.data.result.accessoryIds || [],
      aiPattern: null,
      fromAIConfig: true
    };
    wx.showToast({ title: '已应用到DIY', icon: 'success' });
    wx.navigateBack();
  }
});
