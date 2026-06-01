'use strict';

const { query } = require('../utils/db');

async function getStats() {
  const safeQuery = async (sql, params) => {
    try { return await query(sql, params); } catch (e) { return []; }
  };

  const [
    todayOrders,
    todaySales,
    weekOrders,
    weekSales,
    totalUsers,
    newUsersToday,
    postCount,
    pendingPosts
  ] = await Promise.all([
    safeQuery(
      `SELECT COUNT(*) AS cnt FROM orders WHERE status IN ('paid','completed') AND DATE(created_at)=CURDATE()`
    ),
    safeQuery(
      `SELECT COALESCE(SUM(amount),0) AS total FROM orders WHERE status IN ('paid','completed') AND DATE(created_at)=CURDATE()`
    ),
    safeQuery(
      `SELECT COUNT(*) AS cnt FROM orders WHERE status IN ('paid','completed') AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    ),
    safeQuery(
      `SELECT COALESCE(SUM(amount),0) AS total FROM orders WHERE status IN ('paid','completed') AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    ),
    safeQuery(`SELECT COUNT(*) AS cnt FROM users`),
    safeQuery(`SELECT COUNT(*) AS cnt FROM users WHERE DATE(created_at)=CURDATE()`),
    safeQuery(`SELECT COUNT(*) AS cnt FROM community_posts`),
    safeQuery(`SELECT COUNT(*) AS cnt FROM community_posts WHERE review_status='pending'`)
  ]);

  return {
    todayOrders:    todayOrders[0]?.cnt || 0,
    todaySales:     ((todaySales[0]?.total || 0) / 100).toFixed(2),
    weekOrders:     weekOrders[0]?.cnt || 0,
    weekSales:      ((weekSales[0]?.total || 0) / 100).toFixed(2),
    totalUsers:     totalUsers[0]?.cnt || 0,
    newUsersToday:  newUsersToday[0]?.cnt || 0,
    postCount:      postCount[0]?.cnt || 0,
    pendingReviewPosts: pendingPosts[0]?.cnt || 0
  };
}

module.exports = { getStats };
