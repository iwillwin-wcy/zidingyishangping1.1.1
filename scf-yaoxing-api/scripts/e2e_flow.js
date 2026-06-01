/* eslint-disable no-console */
'use strict';

require('dotenv').config();
const crypto = require('crypto');
const mysql = require('mysql2/promise');

const baseUrl = `http://127.0.0.1:${process.env.PORT || 3000}/api`;
const code = 'test-user-001';
const openid = `mock_${crypto.createHash('sha256').update(code).digest('hex').slice(0, 24)}`;

function pretty(obj) {
  return JSON.stringify(obj, null, 2);
}

async function call(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'yaoxing'
  });
  try {
    await conn.execute(
      `INSERT INTO users (openid, nick_name, avatar_url, created_at, updated_at)
       VALUES (?, ?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE nick_name = VALUES(nick_name), avatar_url = VALUES(avatar_url), updated_at = NOW()`,
      [openid, '测试用户A', 'https://dummyimage.com/400x400/eee/999.png&text=No+Image']
    );

    await conn.execute(
      `INSERT INTO goods (id, name, price, cover, category_id, stock, summary, detail_html)
       VALUES
       (901, '测试商品A', 19900, 'https://dummyimage.com/400x400/eee/999.png&text=Goods+A', 1, 100, '测试商品A简介', '<p>测试商品A详情</p>'),
       (902, '测试商品B', 29900, 'https://dummyimage.com/400x400/eee/999.png&text=Goods+B', 2, 80, '测试商品B简介', '<p>测试商品B详情</p>'),
       (903, '测试商品C', 9900, 'https://dummyimage.com/400x400/eee/999.png&text=Goods+C', 3, 200, '测试商品C简介', '<p>测试商品C详情</p>')
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), price = VALUES(price), cover = VALUES(cover), category_id = VALUES(category_id),
         stock = VALUES(stock), summary = VALUES(summary), detail_html = VALUES(detail_html)`
    );

    await conn.execute('DELETE FROM addresses WHERE openid = ?', [openid]);
    await conn.execute(
      `INSERT INTO addresses (openid, receiver, phone, province, city, district, detail, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [openid, '张三', '13800138000', '广东省', '深圳市', '南山区', '科技园测试路 1 号']
    );

    await conn.execute('DELETE FROM cart WHERE openid = ?', [openid]);
    await conn.execute(
      `INSERT INTO cart (openid, goods_id, quantity, updated_at)
       VALUES
       (?, 901, 1, NOW()),
       (?, 902, 2, NOW())
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), updated_at = NOW()`,
      [openid, openid]
    );
  } finally {
    await conn.end();
  }
}

async function run() {
  await seed();
  const steps = [];

  const s1 = await call('POST', '/user/login', { code, nickName: '测试用户A', avatarUrl: 'https://dummyimage.com/400x400/eee/999.png&text=No+Image' });
  steps.push({ step: '1. 用户注册（首次 login 自动注册）', endpoint: '/api/user/login', params: { code, nickName: '测试用户A', avatarUrl: 'https://dummyimage.com/400x400/eee/999.png&text=No+Image' }, result: s1 });
  const token = s1.data && s1.data.data && s1.data.data.token;

  const s2 = await call('POST', '/user/login', { code, nickName: '测试用户A', avatarUrl: 'https://dummyimage.com/400x400/eee/999.png&text=No+Image' });
  steps.push({ step: '2. 用户登录', endpoint: '/api/user/login', params: { code, nickName: '测试用户A', avatarUrl: 'https://dummyimage.com/400x400/eee/999.png&text=No+Image' }, result: s2 });

  const s3 = await call('GET', '/goods');
  steps.push({ step: '3. 获取商品列表', endpoint: '/api/goods', params: {}, result: s3 });

  const s4 = await call('GET', '/goods/901');
  steps.push({ step: '4. 获取商品详情', endpoint: '/api/goods/901', params: {}, result: s4 });

  const s5Body = { goodsId: 903, quantity: 3 };
  const s5 = await call('POST', '/cart', s5Body, token);
  steps.push({ step: '5. 添加商品到购物车', endpoint: '/api/cart', params: s5Body, result: s5 });

  const s6 = await call('GET', '/cart', undefined, token);
  steps.push({ step: '6. 获取购物车列表', endpoint: '/api/cart', params: {}, result: s6 });

  const s7Body = {
    receiver: '李四',
    phone: '13900139000',
    province: '广东省',
    city: '深圳市',
    district: '福田区',
    detail: '福田中心区测试地址 9 号',
    isDefault: true
  };
  const s7 = await call('POST', '/user/addresses', s7Body, token);
  steps.push({ step: '7. 添加收货地址', endpoint: '/api/user/addresses', params: s7Body, result: s7 });

  const s8 = await call('GET', '/user/addresses', undefined, token);
  steps.push({ step: '8. 获取收货地址列表', endpoint: '/api/user/addresses', params: {}, result: s8 });

  const s9Body = { fromCart: true };
  const s9 = await call('POST', '/orders', s9Body, token);
  steps.push({ step: '9. 创建订单', endpoint: '/api/orders', params: s9Body, result: s9 });

  const s10 = await call('GET', '/orders', undefined, token);
  steps.push({ step: '10. 获取订单列表', endpoint: '/api/orders', params: {}, result: s10 });

  // ── 社区功能测试 ──
  const s11Body = { title: 'e2e测试作品', bagTypeId: 'male', colorId: 'navy', accessoryIds: ['cupPocket'], previewHex: '#1E3A8A', openSource: true };
  const s11 = await call('POST', '/community/posts', s11Body, token);
  steps.push({ step: '11. 发布社区帖子', endpoint: '/api/community/posts', params: s11Body, result: s11 });
  const postId = s11.data?.data?.id || '';

  const s12 = await call('POST', `/community/posts/${postId}/like`, {}, token);
  steps.push({ step: '12. 点赞帖子', endpoint: '/api/community/posts/:id/like', params: {}, result: s12 });

  const s13 = await call('POST', `/community/posts/${postId}/comments`, { content: 'e2e测试评论' }, token);
  steps.push({ step: '13. 发表评论', endpoint: '/api/community/posts/:id/comments', params: { content: 'e2e测试评论' }, result: s13 });

  const s14 = await call('GET', `/community/posts/${postId}/comments`, undefined, token);
  steps.push({ step: '14. 获取评论列表', endpoint: '/api/community/posts/:id/comments', params: {}, result: s14 });

  const s15 = await call('GET', '/community/posts', undefined, token);
  steps.push({ step: '15. 获取社区帖子列表', endpoint: '/api/community/posts', params: {}, result: s15 });

  console.log(pretty({ seeded: { openid, goods: [901, 902, 903] }, steps }));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
