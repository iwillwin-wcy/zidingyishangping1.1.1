'use strict';

const crypto = require('crypto');

const secret = () => process.env.TOKEN_SECRET || 'yaoxing-dev-change-in-prod';

function sign(payloadB64) {
  return crypto.createHmac('sha256', secret()).update(payloadB64).digest('base64url');
}

function issue(openid) {
  const payload = Buffer.from(JSON.stringify({ openid, t: Date.now() }), 'utf8').toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function verify(token) {
  if (!token || typeof token !== 'string') return null;
  const i = token.lastIndexOf('.');
  if (i <= 0) return null;
  const payloadB64 = token.slice(0, i);
  const sig = token.slice(i + 1);
  if (sign(payloadB64) !== sig) return null;
  try {
    const obj = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!obj.openid) return null;
    return obj.openid;
  } catch {
    return null;
  }
}

module.exports = { issue, verify };
