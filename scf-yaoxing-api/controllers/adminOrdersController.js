'use strict';

const { ok, fail } = require('../utils/response');
const svc = require('../services/adminOrdersService');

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
    if (!data) return fail(res, 404, '订单不存在', 404);
    ok(res, data);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.ship = async (req, res) => {
  try {
    const r = await svc.ship(req.params.id, (req.body || {}).trackingNumber);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, r);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.refund = async (req, res) => {
  try {
    const r = await svc.refund(req.params.id, (req.body || {}).action);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, r);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
