'use strict';

const https = require('https');
const crypto = require('crypto');
const appCfg = require('../config/app');

function httpsGetJson(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (c) => {
          raw += c;
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject);
  });
}

/**
 * 微信登录：配置了 WX_APPID/WX_APPSECRET 时走 jscode2session；否则返回稳定 mock openid（便于联调）。
 */
async function codeToSession(jsCode) {
  const { appId, appSecret } = appCfg.wx;
  if (appId && appSecret && jsCode) {
    const u =
      'https://api.weixin.qq.com/sns/jscode2session' +
      `?appid=${encodeURIComponent(appId)}` +
      `&secret=${encodeURIComponent(appSecret)}` +
      `&js_code=${encodeURIComponent(jsCode)}` +
      '&grant_type=authorization_code';
    const data = await httpsGetJson(u);
    if (data.errcode) {
      const err = new Error(data.errmsg || 'wx login error');
      err.code = data.errcode;
      throw err;
    }
    return { openid: data.openid, session_key: data.session_key, unionid: data.unionid };
  }
  const openid = 'mock_' + crypto.createHash('sha256').update(String(jsCode || 'anon')).digest('hex').slice(0, 24);
  return { openid, session_key: 'mock', unionid: undefined };
}

module.exports = { codeToSession };
