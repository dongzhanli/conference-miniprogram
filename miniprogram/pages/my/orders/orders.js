const req = require('../../../utils/request');
Page({
 data: { list: [], order: null },
 onLoad(opts) {
 if (opts.id) this.loadOrder(opts.id);
 else this.load();
 },
 async load() {
 const res = await req.get('/user/my-orders').catch(() => null);
 this.setData({ list: res?.data || [] });
 },
 async loadOrder(id) {
  if (!this.data.list.length) {
    await this.load();
    }
    const order = this.data.list.find(o => o.id == id || o.id === Number(id));
    this.setData({ order: order || null });
 }
});

