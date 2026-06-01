'use strict';

const express = require('express');
const router = express.Router();
const controller = require('../../controllers/adminGoodsController');

router.get('/', controller.list);
router.get('/:id', controller.detail);
router.put('/:id/status', controller.updateStatus);
router.put('/:id', controller.update);
router.post('/', controller.create);

module.exports = router;
