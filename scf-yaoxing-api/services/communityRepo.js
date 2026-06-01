'use strict';

const { query } = require('../utils/db');

// ── 帖子 ──

async function listPosts(openid) {
  return query(
    `SELECT p.*, u.nick_name AS authorName, u.avatar_url AS authorAvatar,
      (SELECT COUNT(1) FROM community_likes l WHERE l.post_id = p.id AND l.openid = ?) > 0 AS liked
     FROM community_posts p
     JOIN users u ON u.openid = p.openid
     ORDER BY p.created_at DESC`,
    [openid]
  );
}

async function getPost(id, openid) {
  const rows = await query(
    `SELECT p.*, u.nick_name AS authorName, u.avatar_url AS authorAvatar,
      (SELECT COUNT(1) FROM community_likes l WHERE l.post_id = p.id AND l.openid = ?) > 0 AS liked
     FROM community_posts p
     JOIN users u ON u.openid = p.openid
     WHERE p.id = ? LIMIT 1`,
    [openid, id]
  );
  return rows[0] || null;
}

async function createPost(openid, data) {
  const id = `cp_${Date.now()}`;
  const {
    title, bagTypeId, colorId, accessoryIds,
    previewHex, openSource, authorName
  } = data;
  await query(
    `INSERT INTO community_posts (id, openid, title, bag_type_id, color_id, accessory_ids,
      preview_hex, open_source, like_count, comment_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NOW())`,
    [id, openid, title, bagTypeId, colorId, JSON.stringify(accessoryIds || []),
     previewHex || '', openSource ? 1 : 0]
  );
  return getPost(id, openid);
}

// ── 点赞 ──

async function toggleLike(postId, openid) {
  const existing = await query(
    'SELECT id FROM community_likes WHERE post_id = ? AND openid = ? LIMIT 1',
    [postId, openid]
  );
  if (existing.length) {
    await query('DELETE FROM community_likes WHERE post_id = ? AND openid = ?', [postId, openid]);
    await query('UPDATE community_posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?', [postId]);
    return { liked: false };
  } else {
    await query('INSERT INTO community_likes (post_id, openid, created_at) VALUES (?, ?, NOW())', [postId, openid]);
    await query('UPDATE community_posts SET like_count = like_count + 1 WHERE id = ?', [postId]);
    return { liked: true };
  }
}

// ── 评论 ──

async function listComments(postId) {
  return query(
    `SELECT c.id, c.content, c.created_at AS createdAt,
      u.nick_name AS userName, u.avatar_url AS userAvatar
     FROM community_comments c
     JOIN users u ON u.openid = c.openid
     WHERE c.post_id = ? ORDER BY c.created_at DESC`,
    [postId]
  );
}

async function createComment(postId, openid, content) {
  await query(
    'INSERT INTO community_comments (post_id, openid, content, created_at) VALUES (?, ?, ?, NOW())',
    [postId, openid, content]
  );
  await query('UPDATE community_posts SET comment_count = comment_count + 1 WHERE id = ?', [postId]);
  return { ok: true };
}

module.exports = { listPosts, getPost, createPost, toggleLike, listComments, createComment };
