const req = require('../../utils/request');
const app = getApp();

Page({
  data: {
    registration_id: '',
    orderInfo: null,
    registrationInfo: null,
    loading: true
  },

  onLoad(opts) {
    if (opts.registration_id) {
      this.setData({ registration_id: opts.registration_id });
      this.loadInfo();
    }
  },

  async loadInfo() {
    const { registration_id } = this.data;

    // 模拟登录获取 token
    if (!app.globalData.token) {
      await app.mockLogin();
    }

    // 创建订单
    const res = await req.post('/pay/create', { registration_id }).catch(err => {
      wx.showToast({ title: err || '创建订单失败', icon: 'none' });
      return null;
    });

    if (res && res.data) {
      this.setData({
        orderInfo: res.data,
        loading: false
      });
    }
  },

  async mockPay() {
    const { orderInfo } = this.data;
    if (!orderInfo) return;

    wx.showLoading({ title: '支付中...' });

    const res = await req.post('/pay/mock-pay', { order_no: orderInfo.order_no }).catch(err => {
      wx.hideLoading();
      wx.showToast({ title: err || '支付失败', icon: 'none' });
      return null;
    });

    wx.hideLoading();

    if (res) {
      wx.showToast({ title: '支付成功', icon: 'success' });
      setTimeout(() => {
        wx.switchTab({ url: '/pages/my/my' });
      }, 1500);
    }
  }
});
