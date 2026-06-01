'use strict';

const { query } = require('../utils/db');

async function list({ page = 1, pageSize = 10, keyword, status, category }) {
  const conditions = [];
  const params = [];

  if (keyword) {
    conditions.push('g.name LIKE ?');
    params.push(`%${keyword}%`);
  }
  if (status === 'on' || status === 'off') {
    conditions.push('g.status = ?');
    params.push(status);
  }
  if (category) {
    conditions.push('g.category_id = ?');
    params.push(Number(category));
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (Number(page) - 1) * Number(pageSize);

  const [countRows, listRows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM goods g ${where}`, params),
    query(
      `SELECT g.id, g.name, g.price, g.cover, g.category_id AS categoryId,
              g.stock, g.status, g.summary, g.created_at AS createTime, g.updated_at AS updateTime,
              COALESCE((SELECT SUM(oi.quantity) FROM order_items oi
               JOIN orders o ON o.id = oi.order_id
               WHERE oi.goods_id = g.id AND o.status IN ('paid','completed')), 0) AS sales
       FROM goods g ${where}
       ORDER BY g.created_at DESC
       LIMIT ${Number(offset)}, ${Number(pageSize)}`,
      params
    )
  ]);

  const list = listRows.map(r => ({
    ...r,
    priceYuan: (r.price / 100).toFixed(2),
    sales: Number(r.sales) || 0
  }));

  return {
    list,
    total: countRows[0]?.total || 0,
    page: Number(page),
    pageSize: Number(pageSize)
  };
}

async function detail(id) {
  const rows = await query(
    `SELECT g.*, c.name AS categoryName
     FROM goods g LEFT JOIN categories c ON c.id = g.category_id
     WHERE g.id = ? LIMIT 1`,
    [Number(id)]
  );
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    ...r,
    priceYuan: (r.price / 100).toFixed(2),
    images: safeJson(r.images),
    specs: safeJson(r.specs),
    tags: safeJson(r.tags),
    sales: Number((await query(
      `SELECT COALESCE(SUM(oi.quantity),0) AS cnt FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.goods_id = ? AND o.status IN ('paid','completed')`,
      [Number(id)]
    ))[0]?.cnt) || 0
  };
}

function safeJson(val) {
  if (!val) return null;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return null; }
}

async function create(data) {
  const { name, price, stock, cover, category_id, summary, detail_html, images, specs, tags } = data;
  if (!name || price == null) return { error: '名称和价格为必填' };
  if (Number(price) < 0) return { error: '价格不能为负' };

  // 验证 JSON 字段
  const imgJson = safeJson(images) ? JSON.stringify(safeJson(images)) : null;
  const specJson = safeJson(specs) ? JSON.stringify(safeJson(specs)) : null;
  const tagJson = safeJson(tags) ? JSON.stringify(safeJson(tags)) : null;

  const result = await query(
    `INSERT INTO goods (name, price, cover, category_id, stock, summary, detail_html, images, specs, tags)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, Number(price), cover || '', Number(category_id) || 1, Number(stock) || 0,
     summary || '', detail_html || '', imgJson, specJson, tagJson]
  );
  return { id: result.insertId };
}

async function update(id, data) {
  const existing = await detail(id);
  if (!existing) return { error: '商品不存在' };

  const fields = [];
  const params = [];
  const allowed = ['name', 'price', 'cover', 'category_id', 'stock', 'summary', 'detail_html', 'status'];

  for (const key of allowed) {
    if (data[key] !== undefined) {
      if (key === 'price' && Number(data.price) < 0) return { error: '价格不能为负' };
      fields.push(`${key} = ?`);
      params.push(key === 'price' || key === 'stock' || key === 'category_id' ? Number(data[key]) : String(data[key]));
    }
  }

  if (data.images !== undefined) {
    fields.push('images = ?');
    params.push(safeJson(data.images) ? JSON.stringify(safeJson(data.images)) : null);
  }
  if (data.specs !== undefined) {
    fields.push('specs = ?');
    params.push(safeJson(data.specs) ? JSON.stringify(safeJson(data.specs)) : null);
  }
  if (data.tags !== undefined) {
    fields.push('tags = ?');
    params.push(safeJson(data.tags) ? JSON.stringify(safeJson(data.tags)) : null);
  }

  if (!fields.length) return { error: '无可更新字段' };

  params.push(Number(id));
  await query(`UPDATE goods SET ${fields.join(', ')} WHERE id = ?`, params);
  return { ok: true };
}

async function updateStatus(id, status) {
  if (!['on', 'off'].includes(status)) return { error: 'status 必须为 on 或 off' };
  await query('UPDATE goods SET status = ? WHERE id = ?', [status, Number(id)]);
  return { ok: true };
}

module.exports = { list, detail, create, update, updateStatus };
