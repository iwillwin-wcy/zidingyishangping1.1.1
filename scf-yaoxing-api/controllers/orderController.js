'use strict';

const { ok, fail } = require('../utils/response');
const { getRepo } = require('../services/repo');

exports.create = async (req, res) => {
  try {
    const { lines, fromCart, addressId } = req.body || {};
    let payload = lines;
    if (fromCart) {
      const cart = await getRepo().listCart(req.openid);
      if (!cart.length) return fail(res, 400, '购物车为空', 400);
      payload = cart.map((x) => ({
        goodsId: x.goodsId,
        quantity: x.quantity,
        designSnapshot: x.designSnapshot
      }));
    }
    const r = await getRepo().createOrder(req.openid, payload, addressId);
    if (r.error) return fail(res, 400, r.error, 400);
    ok(res, r.order);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.list = async (req, res) => {
  try {
    const list = await getRepo().listOrders(req.openid);
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.detail = async (req, res) => {
  try {
    const o = await getRepo().getOrder(req.openid, req.params.id);
    if (!o) return fail(res, 404, '订单不存在', 404);
    ok(res, o);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
