App({
  globalData: {
    userInfo: null,
    baseURL: 'http://1.14.148.77:3000/api',
    token: null
  },
  onLaunch() {
    const token = wx.getStorageSync('token');
    if (token) this.globalData.token = token;
  },

  // 模拟登录（开发阶段用）
  mockLogin() {
    return new Promise((resolve) => {
      this.globalData.token = 'mock_token_' + Date.now();
      wx.setStorageSync('token', this.globalData.token);
      resolve();
    });
  }
});
