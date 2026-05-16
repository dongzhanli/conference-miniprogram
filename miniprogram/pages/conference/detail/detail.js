const req = require('../../../utils/request');
const app = getApp();

Page({
  data: {
    conference: null,
    tickets: [],
    selectedTicket: null
  },

  onLoad(opts) {
    if (opts.id) this.loadDetail(opts.id);
  },

  async loadDetail(id) {
    const res = await req.get(`/conferences/${id}`).catch(() => null);
    if (res && res.data) {
      this.setData({
        conference: res.data,
        tickets: res.data.tickets || []
      });
    }
  },

  selectTicket(e) {
    this.setData({ selectedTicket: e.currentTarget.dataset.tid });
  },

  goRegister() {
    const { conference, selectedTicket } = this.data;
    if (!selectedTicket) {
      return wx.showToast({ title: '请选择票种', icon: 'none' });
    }
    // 跳转到报名表单页
    wx.navigateTo({
      url: `/pages/register/register?conference_id=${conference.id}&ticket_id=${selectedTicket}`
    });
  }
});
