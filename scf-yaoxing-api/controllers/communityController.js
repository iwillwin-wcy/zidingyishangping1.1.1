'use strict';

const { ok, fail } = require('../utils/response');
const repo = require('../services/communityRepo');

exports.listPosts = async (req, res) => {
  try {
    const list = await repo.listPosts(req.openid);
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.getPost = async (req, res) => {
  try {
    const post = await repo.getPost(req.params.id, req.openid);
    if (!post) return fail(res, 404, '帖子不存在', 404);
    ok(res, post);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.createPost = async (req, res) => {
  try {
    const post = await repo.createPost(req.openid, req.body || {});
    ok(res, post);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const result = await repo.toggleLike(req.params.id, req.openid);
    ok(res, result);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.listComments = async (req, res) => {
  try {
    const list = await repo.listComments(req.params.id);
    ok(res, list);
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};

exports.createComment = async (req, res) => {
  try {
    const { content } = req.body || {};
    if (!content || !String(content).trim()) {
      return fail(res, 400, '评论内容不能为空', 400);
    }
    await repo.createComment(req.params.id, req.openid, String(content).trim());
    ok(res, { saved: true });
  } catch (e) {
    fail(res, 500, e.message || '服务器错误', -1);
  }
};
