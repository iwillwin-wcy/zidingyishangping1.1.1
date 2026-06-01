'use strict';

const { ok, fail } = require('../utils/response');
const svc = require('../services/adminUsersService');

exports.list = async (req, res) => {
  try {
    const data = await svc.list(req.query || {});
    ok(res, data);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.detail = async (req, res) => {
  try {
    const data = await svc.detail(req.params.id);
    if (!data) return fail(res, 404, '用户不存在', 404);
    ok(res, data);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const r = await svc.updateStatus(req.params.id, (req.body || {}).status);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, r);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.updateRole = async (req, res) => {
  try {
    const r = await svc.updateRole(req.params.id, (req.body || {}).role);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, r);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
