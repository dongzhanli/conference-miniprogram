const req = require('../../utils/request');
const app = getApp();

Page({
  data: {
    conference_id: '',
    ticket_id: '',
    ticketInfo: null,
    conferenceInfo: null,
    form: {
      name: '',
      phone: '',
      company: '',
      email: '',
      invoice_type: 0,
      invoice_title: '',
      invoice_email: '',
      accommodation: 0,
      special_needs: ''
    }
  },

  onLoad(opts) {
    this.setData({
      conference_id: opts.conference_id,
      ticket_id: opts.ticket_id
    });
    this.loadInfo();
  },

  async loadInfo() {
    const { conference_id, ticket_id } = this.data;
    const res = await req.get(`/conferences/${conference_id}`).catch(() => null);
    if (res && res.data) {
      const ticket = (res.data.tickets || []).find(t => t.id == ticket_id);
      this.setData({
        conferenceInfo: res.data,
        ticketInfo: ticket
      });
    }
  },

  inputChange(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`form.${field}`]: e.detail.value
    });
  },

  switchChange(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`form.${field}`]: e.detail.value ? 1 : 0
    });
  },

  async submit() {
    const { conference_id, ticket_id, form } = this.data;
    const { name, phone } = form;

    if (!name || !phone) {
      return wx.showToast({ title: '请填写姓名和手机号', icon: 'none' });
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return wx.showToast({ title: '手机号格式不正确', icon: 'none' });
    }

    // 检查登录状态，未登录则模拟登录
    if (!app.globalData.token) {
      await app.mockLogin();
    }

    wx.showLoading({ title: '提交中...' });

    const res = await req.post('/registrations', {
      conference_id,
      ticket_id,
      ...form
    }).catch(err => {
      wx.hideLoading();
      wx.showToast({ title: err || '报名失败', icon: 'none' });
      return null;
    });

    wx.hideLoading();

    if (res && res.data) {
      wx.showToast({ title: '报名成功', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({
          url: '/pages/pay/pay?registration_id=' + res.data.registration_id
        });
      }, 1500);
    }
  }
});
