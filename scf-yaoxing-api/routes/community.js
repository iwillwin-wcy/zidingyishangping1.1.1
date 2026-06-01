'use strict';

const express = require('express');
const communityController = require('../controllers/communityController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/posts', communityController.listPosts);
router.post('/posts', communityController.createPost);
router.get('/posts/:id', communityController.getPost);
router.post('/posts/:id/like', communityController.toggleLike);
router.post('/posts/:id/comments', communityController.createComment);
router.get('/posts/:id/comments', communityController.listComments);

module.exports = router;
