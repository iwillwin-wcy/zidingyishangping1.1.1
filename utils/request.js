const APP_CONFIG = require("../config/app-config");

function normalizePath(path) {
  if (!path) return "";
  return path.startsWith("/") ? path : `/${path}`;
}

function getToken() {
  return wx.getStorageSync("token") || "";
}

function formatErrorMessage(err) {
  if (!err) return "请求失败，请稍后重试";
  if (typeof err === "string") return err;
  return err.message || "请求失败，请稍后重试";
}

function request(options = {}) {
  const path = normalizePath(options.url || "");
  const url = `${APP_CONFIG.api.baseUrl}${path}`;
  const method = (options.method || "GET").toUpperCase();
  const showError = options.showError !== false;
  const token = options.token || getToken();

  const headers = Object.assign(
    {
      "content-type": "application/json"
    },
    options.header || {}
  );
  if (token) headers.Authorization = `Bearer ${token}`;

  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method,
      data: options.data || {},
      timeout: options.timeout || APP_CONFIG.api.timeout || 15000,
      header: headers,
      success(res) {
        const { statusCode, data } = res;
        if (statusCode < 200 || statusCode >= 300) {
          const err = new Error(`HTTP ${statusCode}`);
          err.statusCode = statusCode;
          err.response = data;
          // 401 是登录态问题，由 auth 模块静默处理，不弹 toast 阻断页面跳转
          if (showError && statusCode !== 401 && statusCode !== 403) {
            wx.showToast({ title: `请求失败(${statusCode})`, icon: "none" });
          }
          reject(err);
          return;
        }

        // 统一后端响应格式：{ code, msg, data }
        if (data && typeof data === "object" && Object.prototype.hasOwnProperty.call(data, "code")) {
          if (data.code === 0) {
            resolve(data.data);
            return;
          }
          const err = new Error(data.msg || "业务处理失败");
          err.code = data.code;
          err.response = data;
          if (showError) {
            wx.showToast({ title: err.message, icon: "none" });
          }
          reject(err);
          return;
        }

        // 兼容非标准返回
        resolve(data);
      },
      fail(err) {
        const message = formatErrorMessage(err);
        if (showError) {
          wx.showToast({ title: message, icon: "none" });
        }
        reject(new Error(message));
      }
    });
  });
}

function get(url, params = {}) {
  return request({ url, method: "GET", data: params });
}

function post(url, data = {}) {
  return request({ url, method: "POST", data });
}

function put(url, data = {}) {
  return request({ url, method: "PUT", data });
}

function del(url, data = {}) {
  return request({ url, method: "DELETE", data });
}

module.exports = { request, get, post, put, del };
