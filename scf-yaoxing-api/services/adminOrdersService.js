'use strict';

const { query } = require('../utils/db');

async function list({ page = 1, pageSize = 10, status, keyword, startDate, endDate }) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('o.status = ?');
    params.push(status);
  }
  if (keyword) {
    conditions.push('(o.id LIKE ? OR a.receiver LIKE ? OR a.phone LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  if (startDate) {
    conditions.push('o.created_at >= ?');
    params.push(startDate);
  }
  if (endDate) {
    conditions.push('o.created_at <= ?');
    params.push(endDate);
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (Number(page) - 1) * Number(pageSize);

  const [countRows, listRows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM orders o ${where}`, params),
    query(
      `SELECT o.id, o.openid, u.nick_name AS nickName, u.avatar_url AS avatarUrl,
              o.amount, o.status, o.tracking_number AS trackingNumber,
              o.ship_time AS shipTime, o.refund_status AS refundStatus, o.refund_time AS refundTime,
              o.created_at AS createTime, o.updated_at AS updateTime
       FROM orders o
       LEFT JOIN users u ON u.openid = o.openid
       ${where}
       ORDER BY o.created_at DESC
       LIMIT ${Number(offset)}, ${Number(pageSize)}`,
      params
    )
  ]);

  const list = listRows.map(r => ({
    ...r,
    amountYuan: (r.amount / 100).toFixed(2)
  }));

  return { list, total: countRows[0]?.total || 0, page: Number(page), pageSize: Number(pageSize) };
}

async function detail(id) {
  const rows = await query(
    `SELECT o.*, u.nick_name AS nickName, u.avatar_url AS avatarUrl
     FROM orders o LEFT JOIN users u ON u.openid = o.openid
     WHERE o.id = ? LIMIT 1`, [id]
  );
  if (!rows[0]) return null;

  const items = await query(
    `SELECT oi.*, g.cover AS goodsCover
     FROM order_items oi LEFT JOIN goods g ON g.id = oi.goods_id
     WHERE oi.order_id = ?`, [id]
  );

  const address = rows[0].address_id ? (await query(
    `SELECT receiver, phone, province, city, district, detail
     FROM addresses WHERE id = ? LIMIT 1`, [rows[0].address_id]
  ))[0] : null;

  return {
    ...rows[0],
    amountYuan: (rows[0].amount / 100).toFixed(2),
    items: items.map(i => ({
      ...i,
      priceYuan: (i.price / 100).toFixed(2),
      designSnapshot: typeof i.design_snapshot === 'string' ? JSON.parse(i.design_snapshot) : i.design_snapshot
    })),
    address
  };
}

async function ship(id, trackingNumber) {
  if (!trackingNumber) return { error: '请填写快递单号' };
  await query(
    `UPDATE orders SET tracking_number = ?, ship_time = NOW(), status = 'shipped' WHERE id = ? AND status = 'paid'`,
    [String(trackingNumber), id]
  );
  return { ok: true };
}

async function refund(id, action) {
  if (action === 'approve') {
    await query(
      `UPDATE orders SET refund_status = 'approved', refund_time = NOW(), status = 'refunded'
       WHERE id = ? AND refund_status IS NULL`, [id]
    );
  } else if (action === 'reject') {
    await query(
      `UPDATE orders SET refund_status = 'rejected' WHERE id = ? AND refund_status IS NULL`, [id]
    );
  } else {
    return { error: 'action 必须为 approve 或 reject' };
  }
  return { ok: true };
}

module.exports = { list, detail, ship, refund };
