const req = require('../../../utils/request');
Page({
  data: { list: [] },
  onShow() { this.load(); },
  async load() {
    const res = await req.get('/registrations/my').catch(() => null);
    this.setData({ list: res?.data || [] });
  }
});
