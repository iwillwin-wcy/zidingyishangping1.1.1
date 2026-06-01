'use strict';

const { ok, fail } = require('../utils/response');
const { getStats } = require('../services/adminDashboardService');

exports.stats = async (req, res) => {
  try {
    const data = await getStats();
    ok(res, data);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
