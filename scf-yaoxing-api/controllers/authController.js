'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ok, fail } = require('../utils/response');
const { getRepo } = require('../services/repo');
const { JWT_SECRET } = require('../middleware/authenticateAdmin');

exports.adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return fail(res, 400, '请输入用户名和密码', 400);
    }

    // 查询管理员用户
    const user = await getRepo().getUserByUsername(String(username));
    if (!user) {
      return fail(res, 401, '用户名或密码错误', 401);
    }

    if (user.role !== 'admin') {
      return fail(res, 403, '非管理员账号', 403);
    }

    if (user.status === 'disabled') {
      return fail(res, 403, '账号已被禁用', 403);
    }

    // 验证密码
    if (!user.password_hash) {
      return fail(res, 401, '该账号未设置密码', 401);
    }

    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      return fail(res, 401, '用户名或密码错误', 401);
    }

    // 签发 JWT（24小时）
    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    ok(res, {
      token,
      adminInfo: {
        id: user.id,
        username: user.username,
        nickName: user.nick_name,
        avatarUrl: user.avatar_url,
        role: user.role
      }
    });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
