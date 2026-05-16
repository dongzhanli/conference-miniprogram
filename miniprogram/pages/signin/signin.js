Page({
  data: { conference_id: '', signin_success: false },
  onLoad(opts) { if (opts.conference_id) this.setData({ conference_id: opts.conference_id }); },
  async doSignIn() {
    // TODO: 调用签到接口
    this.setData({ signin_success: true });
  }
});
