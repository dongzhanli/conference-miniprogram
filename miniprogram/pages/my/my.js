const req = require('../../utils/request');
const app = getApp();

Page({
  data: {
    userInfo: null,
    registrations: [],
    orders: []
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    // 模拟登录
    if (!app.globalData.token) {
      await app.mockLogin();
    }

    const regs = await req.get('/registrations/my').catch(() => ({ data: [] }));
    const orders = await req.get('/user/my-orders').catch(() => ({ data: [] }));

    this.setData({
      registrations: regs.data || [],
      orders: orders.data || []
    });
  },

  goRegDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/my/registrations/registrations?id=${id}` });
  },

  goOrderDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/my/orders/orders?id=${id}` });
  }
});
