'use strict';

const { verify } = require('../utils/token');

function getBearer(req) {
  const h = req.headers.authorization || req.headers.Authorization;
  if (!h || typeof h !== 'string') return null;
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

function requireAuth(req, res, next) {
  const token = getBearer(req) || (req.headers['x-yaoxing-token'] && String(req.headers['x-yaoxing-token']));
  const openid = token ? verify(token) : null;
  if (!openid) {
    return res.status(401).json({ code: 401, msg: '未登录或 token 无效', data: null });
  }
  req.openid = openid;
  next();
}

module.exports = { requireAuth, getBearer };
