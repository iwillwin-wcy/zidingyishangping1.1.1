'use strict';

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'yaoxing-admin-jwt-secret-change-in-prod';

function getBearer(req) {
  const h = req.headers.authorization || req.headers.Authorization;
  if (!h || typeof h !== 'string') return null;
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

function authenticateAdmin(req, res, next) {
  const token = getBearer(req);
  if (!token) {
    return res.status(401).json({ code: 401, msg: '未登录', data: null });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ code: 403, msg: '无管理员权限', data: null });
    }
    req.adminId = decoded.userId;
    req.adminRole = decoded.role;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ code: 401, msg: 'token 已过期', data: null });
    }
    return res.status(401).json({ code: 401, msg: 'token 无效', data: null });
  }
}

module.exports = { authenticateAdmin, JWT_SECRET };
