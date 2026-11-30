const app = getApp();

function request(options) {
  const { url, method = "GET", data } = options;
  const apiBase = app.globalData.apiBase || require("./config").apiBase;
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${apiBase}${url}`,
      method,
      data,
      header: {
        "Content-Type": "application/json",
        ...(app.globalData.token ? { Authorization: `Bearer ${app.globalData.token}` } : {}),
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          // success 只表示网络通信完成，res.errMsg 往往固定为 request:ok，不能作为业务错误提示。
          const detail = res.data && res.data.detail;
          const msg = typeof detail === "string"
            ? detail
            : detail
              ? JSON.stringify(detail)
              : `请求失败（HTTP ${res.statusCode}）`;
          const err = new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
          err.statusCode = res.statusCode;
          err.data = res.data;
          reject(err);
        }
      },
      fail(err) {
        const msg = err && err.errMsg && err.errMsg !== "request:ok" ? err.errMsg : "网络请求失败，请检查网络后重试";
        reject(new Error(msg));
      },
    });
  });
}

module.exports = { request };
