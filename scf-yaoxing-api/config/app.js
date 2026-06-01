'use strict';

module.exports = {
  name: '曜行背包商城',
  apiPrefix: '/api',
  wx: {
    appId: process.env.WX_APPID || '',
    appSecret: process.env.WX_APPSECRET || ''
  }
};
