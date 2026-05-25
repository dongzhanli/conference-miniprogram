const req = require('../../../utils/request');
const app = getApp();

// 格式化 ISO 时间为中文日期
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' +
    String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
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
    const res = await req.get('/conferences/' + id).catch(() => null);
    if (res && res.data) {
      const c = res.data;
      // 格式化时间
      c.start_time = fmtDate(c.start_time);
      c.end_time = fmtDate(c.end_time);
      // 处理票种数据
      var tickets = (c.tickets || []).map(function(t) {
        t.description = t.description || '';
        var remain = t.quantity - t.sold_count;
        t.remainText = t.quantity === -1 ? '不限' : remain + '张';
        return t;
      });
      this.setData({ conference: c, tickets: tickets });
    }
  },

  selectTicket(e) {
    this.setData({ selectedTicket: e.currentTarget.dataset.tid });
  },

  goRegister() {
    var d = this.data;
    if (!d.selectedTicket) {
      return wx.showToast({ title: '请选择票种', icon: 'none' });
    }
    wx.navigateTo({
      url: '/pages/register/register?conference_id=' + d.conference.id + '&ticket_id=' + d.selectedTicket
    });
  }
});
