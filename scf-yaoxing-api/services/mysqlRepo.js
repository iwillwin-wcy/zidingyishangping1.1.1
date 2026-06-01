'use strict';

const { query } = require('../utils/db');

module.exports = {
  async upsertUserByOpenid(openid, profile = {}) {
    const nickName = String(profile.nickName || '曜行用户').slice(0, 50);
    const avatarUrl = String(profile.avatarUrl || '').slice(0, 500);
    await query(
      `INSERT INTO users (openid, nick_name, avatar_url, created_at, updated_at)
       VALUES (?, ?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         nick_name = VALUES(nick_name),
         avatar_url = VALUES(avatar_url),
         updated_at = NOW()`,
      [openid, nickName, avatarUrl]
    );
    return this.getUserByOpenid(openid);
  },

  async getUserByOpenid(openid) {
    const rows = await query(
      `SELECT id, openid, nick_name AS nickName, avatar_url AS avatarUrl,
              created_at AS createdAt, updated_at AS updatedAt
       FROM users WHERE openid = ? LIMIT 1`,
      [openid]
    );
    return rows[0] || null;
  },

  async listCategories() {
    return query('SELECT id, name FROM categories ORDER BY id ASC');
  },

  async listGoods({ categoryId } = {}) {
    if (categoryId != null && categoryId !== '') {
      return query(
        'SELECT id, name, price, cover, category_id AS categoryId, stock, summary FROM goods WHERE category_id = ? ORDER BY id ASC',
        [Number(categoryId)]
      );
    }
    return query(
      'SELECT id, name, price, cover, category_id AS categoryId, stock, summary FROM goods ORDER BY id ASC'
    );
  },

  async getGoods(id) {
    const rows = await query(
      'SELECT id, name, price, cover, category_id AS categoryId, stock, summary, detail_html AS detailHtml FROM goods WHERE id = ? LIMIT 1',
      [Number(id)]
    );
    return rows[0] || null;
  },

  async getUserByUsername(username) {
    const rows = await query(
      `SELECT id, openid, username, password_hash AS password_hash, role, status,
              nick_name, avatar_url AS avatarUrl,
              created_at AS createdAt, updated_at AS updatedAt
       FROM users WHERE username = ? LIMIT 1`,
      [username]
    );
    return rows[0] || null;
  },

  async listCart(openid) {
    return query(
      `SELECT c.goods_id AS goodsId, g.name, g.price, g.cover, c.quantity, g.stock,
              c.design_snapshot AS designSnapshot
       FROM cart c JOIN goods g ON g.id = c.goods_id
       WHERE c.openid = ? ORDER BY c.updated_at DESC`,
      [openid]
    );
  },

  async upsertCartLine(openid, goodsId, quantity, designSnapshot) {
    const gid = Number(goodsId);
    const q = Number(quantity);
    // DIY 商品 (id=999) 跳过库存校验
    if (gid !== 999) {
      const rows = await query('SELECT id, stock FROM goods WHERE id = ? LIMIT 1', [gid]);
      if (!rows[0]) return { error: '商品不存在' };
      if (!Number.isFinite(q) || q < 1) return { error: '数量无效' };
      if (q > rows[0].stock) return { error: '库存不足' };
    }
    const snap = designSnapshot ? JSON.stringify(designSnapshot) : null;
    await query(
      `INSERT INTO cart (openid, goods_id, quantity, design_snapshot, updated_at)
       VALUES (?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity),
                               design_snapshot = VALUES(design_snapshot),
                               updated_at = NOW()`,
      [openid, gid, q, snap]
    );
    return { ok: true };
  },

  async deleteCartLine(openid, goodsId) {
    await query('DELETE FROM cart WHERE openid = ? AND goods_id = ?', [openid, Number(goodsId)]);
    return { ok: true };
  },

  async clearCart(openid) {
    await query('DELETE FROM cart WHERE openid = ?', [openid]);
    return { ok: true };
  },

  async createOrder(openid, lines, addressId) {
    if (!lines || !lines.length) return { error: '订单商品为空' };
    const conn = await require('../utils/db').getPool().getConnection();
    try {
      await conn.beginTransaction();
      let amount = 0;
      const items = [];
      for (const line of lines) {
        const gid = Number(line.goodsId);
        const qty = Number(line.quantity);
        // DIY 商品 (id=999) 跳过库存校验
        if (gid !== 999) {
          const [gr] = await conn.execute('SELECT id, name, price, cover, stock FROM goods WHERE id = ? FOR UPDATE', [gid]);
          const g = gr[0];
          if (!g) throw new Error(`商品不存在: ${gid}`);
          if (!Number.isFinite(qty) || qty < 1) throw new Error('数量无效');
          if (qty > g.stock) throw new Error(`库存不足: ${g.name}`);
          amount += g.price * qty;
          items.push({ goodsId: g.id, name: g.name, price: g.price, quantity: qty, cover: g.cover });
        } else {
          // DIY 商品：价格从 design_snapshot 读取
          const snap = line.designSnapshot || {};
          const unitPrice = Number(snap.totalPrice || 0) * 100; // 元→分
          amount += Math.round(unitPrice * qty);
          items.push({ goodsId: 999, name: 'DIY定制双肩包', price: Math.round(unitPrice),
                       quantity: qty, cover: '', designSnapshot: snap });
        }
      }
      const id = `YX${Date.now()}${Math.random().toString(16).slice(2, 6)}`;
      await conn.execute(
        'INSERT INTO orders (id, openid, amount, status, address_id, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [id, openid, amount, 'pending', addressId || null]
      );
      for (const it of items) {
        const snap = it.designSnapshot ? JSON.stringify(it.designSnapshot) : null;
        await conn.execute(
          'INSERT INTO order_items (order_id, goods_id, name, price, quantity, cover, design_snapshot) VALUES (?,?,?,?,?,?,?)',
          [id, it.goodsId, it.name, it.price, it.quantity, it.cover, snap]
        );
        if (it.goodsId !== 999) {
          await conn.execute('UPDATE goods SET stock = stock - ? WHERE id = ?', [it.quantity, it.goodsId]);
        }
      }
      for (const it of items) {
        await conn.execute('DELETE FROM cart WHERE openid = ? AND goods_id = ?', [openid, it.goodsId]);
      }
      await conn.commit();
      const order = {
        id,
        openid,
        amount,
        status: 'pending',
        items,
        createdAt: new Date().toISOString()
      };
      return { order };
    } catch (e) {
      await conn.rollback();
      return { error: e.message || '下单失败' };
    } finally {
      conn.release();
    }
  },

  async listOrders(openid) {
    return query(
      `SELECT o.id, o.amount, o.status, o.created_at AS createdAt,
        (SELECT COALESCE(SUM(quantity),0) FROM order_items i WHERE i.order_id = o.id) AS itemCount
       FROM orders o WHERE o.openid = ? ORDER BY o.created_at DESC`,
      [openid]
    );
  },

  async getOrder(openid, id) {
    const orows = await query(
      'SELECT id, openid, amount, status, created_at AS createdAt FROM orders WHERE id = ? AND openid = ? LIMIT 1',
      [id, openid]
    );
    if (!orows[0]) return null;
    const items = await query(
      'SELECT goods_id AS goodsId, name, price, quantity, cover, design_snapshot AS designSnapshot FROM order_items WHERE order_id = ? ORDER BY id ASC',
      [id]
    );
    return { ...orows[0], items };
  },

  async listAddresses(openid) {
    return query(
      `SELECT id, receiver, phone, province, city, district, detail,
              is_default AS isDefault, created_at AS createdAt, updated_at AS updatedAt
       FROM addresses WHERE openid = ? ORDER BY is_default DESC, updated_at DESC`,
      [openid]
    );
  },

  async getAddress(openid, id) {
    const rows = await query(
      `SELECT id, receiver, phone, province, city, district, detail,
              is_default AS isDefault, created_at AS createdAt, updated_at AS updatedAt
       FROM addresses WHERE id = ? AND openid = ? LIMIT 1`,
      [Number(id), openid]
    );
    return rows[0] || null;
  },

  async createAddress(openid, payload) {
    const receiver = String(payload.receiver || '').trim();
    const phone = String(payload.phone || '').trim();
    const province = String(payload.province || '').trim();
    const city = String(payload.city || '').trim();
    const district = String(payload.district || '').trim();
    const detail = String(payload.detail || '').trim();
    const isDefault = Number(payload.isDefault ? 1 : 0);
    if (!receiver || !phone || !province || !city || !district || !detail) {
      return { error: '收货地址信息不完整' };
    }
    if (isDefault) {
      await query('UPDATE addresses SET is_default = 0 WHERE openid = ?', [openid]);
    }
    const r = await query(
      `INSERT INTO addresses
       (openid, receiver, phone, province, city, district, detail, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [openid, receiver, phone, province, city, district, detail, isDefault]
    );
    return this.getAddress(openid, r.insertId);
  },

  async updateAddress(openid, id, payload) {
    const existing = await this.getAddress(openid, id);
    if (!existing) return null;
    const next = {
      receiver: String(payload.receiver ?? existing.receiver).trim(),
      phone: String(payload.phone ?? existing.phone).trim(),
      province: String(payload.province ?? existing.province).trim(),
      city: String(payload.city ?? existing.city).trim(),
      district: String(payload.district ?? existing.district).trim(),
      detail: String(payload.detail ?? existing.detail).trim(),
      isDefault: Number(payload.isDefault != null ? (payload.isDefault ? 1 : 0) : existing.isDefault ? 1 : 0)
    };
    if (!next.receiver || !next.phone || !next.province || !next.city || !next.district || !next.detail) {
      return { error: '收货地址信息不完整' };
    }
    if (next.isDefault) {
      await query('UPDATE addresses SET is_default = 0 WHERE openid = ?', [openid]);
    }
    await query(
      `UPDATE addresses
       SET receiver = ?, phone = ?, province = ?, city = ?, district = ?, detail = ?, is_default = ?, updated_at = NOW()
       WHERE id = ? AND openid = ?`,
      [next.receiver, next.phone, next.province, next.city, next.district, next.detail, next.isDefault, Number(id), openid]
    );
    return this.getAddress(openid, id);
  },

  async deleteAddress(openid, id) {
    await query('DELETE FROM addresses WHERE id = ? AND openid = ?', [Number(id), openid]);
    return { ok: true };
  }
};
