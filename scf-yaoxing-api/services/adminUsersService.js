'use strict';

const { query } = require('../utils/db');

async function list({ page = 1, pageSize = 10, keyword, role }) {
  const conditions = [];
  const params = [];

  if (keyword) {
    conditions.push('(u.username LIKE ? OR u.nick_name LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (role && ['customer', 'admin'].includes(role)) {
    conditions.push('u.role = ?');
    params.push(role);
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (Number(page) - 1) * Number(pageSize);

  const [countRows, listRows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM users u ${where}`, params),
    query(
      `SELECT u.id, u.openid, u.username, u.nick_name AS nickName, u.avatar_url AS avatarUrl,
              u.role, u.status, u.created_at AS createTime
       FROM users u ${where}
       ORDER BY u.created_at DESC
       LIMIT ${Number(offset)}, ${Number(pageSize)}`,
      params
    )
  ]);

  return { list: listRows, total: countRows[0]?.total || 0, page: Number(page), pageSize: Number(pageSize) };
}

async function detail(id) {
  const rows = await query(
    `SELECT u.id, u.openid, u.username, u.nick_name AS nickName, u.avatar_url AS avatarUrl,
            u.role, u.status, u.created_at AS createTime, u.updated_at AS updateTime
     FROM users u WHERE u.id = ? LIMIT 1`, [Number(id)]
  );
  if (!rows[0]) return null;

  const [orderStats, postCount] = await Promise.all([
    query(
      `SELECT COUNT(*) AS totalOrders, COALESCE(SUM(o.amount),0) AS totalSpent
       FROM orders o WHERE o.openid = ? AND o.status IN ('paid','completed','shipped')`,
      [rows[0].openid]
    ),
    query(`SELECT COUNT(*) AS cnt FROM community_posts WHERE openid = ?`, [rows[0].openid])
  ]);

  return {
    ...rows[0],
    totalOrders: orderStats[0]?.totalOrders || 0,
    totalSpent: ((orderStats[0]?.totalSpent || 0) / 100).toFixed(2),
    postCount: postCount[0]?.cnt || 0
  };
}

async function updateStatus(id, status) {
  if (!['active', 'disabled'].includes(status)) return { error: 'status 必须为 active 或 disabled' };
  await query('UPDATE users SET status = ? WHERE id = ?', [status, Number(id)]);
  return { ok: true };
}

async function updateRole(id, role) {
  if (!['customer', 'admin'].includes(role)) return { error: 'role 必须为 customer 或 admin' };
  await query('UPDATE users SET role = ? WHERE id = ?', [role, Number(id)]);
  return { ok: true };
}

module.exports = { list, detail, updateStatus, updateRole };
