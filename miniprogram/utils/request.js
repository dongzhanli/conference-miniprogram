const app = getApp();
const baseURL = app.globalData.baseURL;

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: baseURL + url,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (app.globalData.token || '')
      },
      success(res) {
        if (res.data.code === 0) resolve(res.data);
        else reject(res.data.message);
      },
      fail(err) { reject('网络错误'); }
    });
  });
}

module.exports = {
  get: (url) => request(url, 'GET'),
  post: (url, data) => request(url, 'POST', data),
  put: (url, data) => request(url, 'PUT', data),
  del: (url) => request(url, 'DELETE')
};
