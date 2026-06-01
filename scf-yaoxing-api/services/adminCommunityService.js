'use strict';

const { query } = require('../utils/db');

async function list({ page = 1, pageSize = 10, reviewStatus }) {
  const conditions = [];
  const params = [];
  if (reviewStatus && ['pending', 'approved', 'rejected'].includes(reviewStatus)) {
    conditions.push('review_status = ?');
    params.push(reviewStatus);
  }
  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (Number(page) - 1) * Number(pageSize);

  const [countRows, listRows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM community_posts ${where}`, params),
    query(
      `SELECT p.*, u.nick_name AS authorName, u.avatar_url AS authorAvatar
       FROM community_posts p LEFT JOIN users u ON u.openid = p.openid
       ${where} ORDER BY p.created_at DESC LIMIT ${Number(offset)}, ${Number(pageSize)}`,
      params
    )
  ]);
  return { list: listRows, total: countRows[0]?.total || 0, page: Number(page), pageSize: Number(pageSize) };
}

async function review(id, reviewStatus) {
  if (!['approved', 'rejected'].includes(reviewStatus)) return { error: '状态非法' };
  await query('UPDATE community_posts SET review_status = ? WHERE id = ?', [reviewStatus, id]);
  return { ok: true };
}

module.exports = { list, review };
