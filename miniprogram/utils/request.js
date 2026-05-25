const app = getApp();
const baseURL = app.globalData.baseURL;

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: baseURL + url,
      method,
      data,
      timeout: 10000,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (app.globalData.token || '')
      },
      success(res) {
        console.log('API响应:', url, res.statusCode, JSON.stringify(res.data).substring(0, 200));
        if (res.data.code === 0) resolve(res.data);
        else reject(res.data.message);
      },
      fail(err) {
        console.error('API失败:', url, JSON.stringify(err));
        reject('网络错误: ' + (err.errMsg || '未知'));
      }
    });
  });
}

module.exports = {
  get: (url) => request(url, 'GET'),
  post: (url, data) => request(url, 'POST', data),
  put: (url, data) => request(url, 'PUT', data),
  del: (url) => request(url, 'DELETE')
};
