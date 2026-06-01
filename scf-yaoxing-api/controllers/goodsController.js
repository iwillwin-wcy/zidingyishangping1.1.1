'use strict';

const { ok, fail } = require('../utils/response');
const { getRepo } = require('../services/repo');

exports.categories = async (req, res) => {
  try {
    const list = await getRepo().listCategories();
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.list = async (req, res) => {
  try {
    const list = await getRepo().listGoods({ categoryId: req.query.categoryId });
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.detail = async (req, res) => {
  try {
    const g = await getRepo().getGoods(req.params.id);
    if (!g) return fail(res, 404, '商品不存在', 404);
    ok(res, g);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
