'use strict';

const { ok, fail } = require('../utils/response');
const svc = require('../services/adminCommunityService');

exports.list = async (req, res) => {
  try { ok(res, await svc.list(req.query || {})); }
  catch (e) { fail(res, 500, e.message || '服务器错误', -1); }
};

exports.review = async (req, res) => {
  try {
    const r = await svc.review(req.params.id, (req.body || {}).reviewStatus);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, r);
  } catch (e) { fail(res, 500, e.message || '服务器错误', -1); }
};
