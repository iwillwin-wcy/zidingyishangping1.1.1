'use strict';
const express = require('express');
const router = express.Router();
const c = require('../../controllers/adminCommunityController');
router.get('/posts', c.list);
router.put('/posts/:id/review', c.review);
module.exports = router;
