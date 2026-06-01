// 本地缓存工具：让页面逻辑更简洁
function setStorage(key, value) {
  wx.setStorageSync(key, value);
}

function getStorage(key, defaultValue = null) {
  const value = wx.getStorageSync(key);
  return value || defaultValue;
}

module.exports = {
  setStorage,
  getStorage
};
