'use strict';

const { ok, fail } = require('../utils/response');
const { codeToSession } = require('../utils/wxLogin');
const { issue } = require('../utils/token');
const { getRepo } = require('../services/repo');

exports.login = async (req, res) => {
  try {
    const { code } = req.body || {};
    if (!code) return fail(res, 400, '缺少 code', 400);
    const sess = await codeToSession(code);
    await getRepo().upsertUserByOpenid(sess.openid, req.body || {});
    const token = issue(sess.openid);
    ok(res, {
      token,
      openid: sess.openid,
      expiresIn: 7200
    });
  } catch (e) {
    fail(res, 502, e.message || '登录失败', 502);
  }
};

exports.me = async (req, res) => {
  try {
    const me = await getRepo().getUserByOpenid(req.openid);
    ok(res, me || { openid: req.openid, nickName: '曜行用户', avatarUrl: '' });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { nickName, avatarUrl } = req.body || {};
    const user = await getRepo().upsertUserByOpenid(req.openid, { nickName, avatarUrl });
    ok(res, user);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.listAddresses = async (req, res) => {
  try {
    const list = await getRepo().listAddresses(req.openid);
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.createAddress = async (req, res) => {
  try {
    const row = await getRepo().createAddress(req.openid, req.body || {});
    if (row && row.error) return fail(res, 400, row.error, 400);
    ok(res, row);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const row = await getRepo().updateAddress(req.openid, req.params.id, req.body || {});
    if (row && row.error) return fail(res, 400, row.error, 400);
    if (!row) return fail(res, 404, '收货地址不存在', 404);
    ok(res, row);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    await getRepo().deleteAddress(req.openid, req.params.id);
    ok(res, { deleted: true });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
