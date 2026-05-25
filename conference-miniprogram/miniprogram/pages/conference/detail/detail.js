const req = require('../../../utils/request');
const app = getApp();
function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  const y = dt.getFullYear();
  const m = dt.getMonth() + 1;
  const day = dt.getDate();
  const h = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return y + '年' + m + '月' + day + '日 ' + h + ':' + min;
}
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
      c.start_time = fmtDate(c.start_time);
      c.end_time = fmtDate(c.end_time);
      this.setData({
        conference: res.data,
        tickets: (res.data.tickets || []).map(t => ({...t, description: t.description || '', remainText: t.quantity === -1 ? '不限' : (t.quantity - t.sold_count) + '张'}))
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
