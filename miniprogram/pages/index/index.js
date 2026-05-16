const req = require('../../utils/request');
Page({
  data: { conferences: [], status: '' },
  onLoad() { this.load(); },
  async load() {
    const res = await req.get('/conferences').catch(() => ({ data: [] }));
    this.setData({ conferences: res.data || [] });
  },
  goDetail(e) {
    wx.navigateTo({ url: '/pages/conference/detail/detail?id=' + e.currentTarget.dataset.id });
  }
});
