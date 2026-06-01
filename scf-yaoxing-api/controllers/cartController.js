'use strict';

const { ok, fail } = require('../utils/response');
const { getRepo } = require('../services/repo');

exports.list = async (req, res) => {
  try {
    const list = await getRepo().listCart(req.openid);
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.addOrUpdate = async (req, res) => {
  try {
    const { goodsId, quantity, designSnapshot } = req.body || {};
    const r = await getRepo().upsertCartLine(req.openid, goodsId, quantity, designSnapshot || null);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, { saved: true });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.updateQty = async (req, res) => {
  try {
    const qty = (req.body && req.body.quantity) ?? req.query.quantity;
    const r = await getRepo().upsertCartLine(req.openid, req.params.goodsId, qty);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, { saved: true });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.remove = async (req, res) => {
  try {
    await getRepo().deleteCartLine(req.openid, req.params.goodsId);
    ok(res, { removed: true });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.clear = async (req, res) => {
  try {
    await getRepo().clearCart(req.openid);
    ok(res, { cleared: true });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
