'use strict';

const express = require('express');
const goodsController = require('../controllers/goodsController');

const router = express.Router();

router.get('/categories', goodsController.categories);
router.get('/', goodsController.list);
router.get('/:id', goodsController.detail);

module.exports = router;
