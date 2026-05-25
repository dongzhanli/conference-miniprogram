const req = require('../../utils/request');

function fmtDate(iso) {
  if (!iso) return '';
  var d = new Date(iso);
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' +
    String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

Page({
  data: { conferences: [], status: '' },
  onLoad() { this.load(); },
  async load() {
    try {
      console.log('开始加载...');
      const res = await req.get('/conferences');
      console.log('收到数据:', JSON.stringify(res).substring(0, 300));
      var list = (res.data || []).map(function(c) {
        c.start_time = fmtDate(c.start_time);
        c.end_time = fmtDate(c.end_time);
        return c;
      });
      console.log('列表数量:', list.length);
      this.setData({ conferences: list });
      console.log('setData 完成');
    }
    catch (err) {
      console.error('加载失败:', err);
      wx.showModal({ title: '错误', content: String(err) + ' | type:' + typeof err, showCancel: false });
    }
  },
  goDetail(e) {
    wx.navigateTo({ url: '/pages/conference/detail/detail?id=' + e.currentTarget.dataset.id });
  }
});
