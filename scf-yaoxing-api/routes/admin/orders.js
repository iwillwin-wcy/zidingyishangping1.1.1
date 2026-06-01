'use strict';

const express = require('express');
const router = express.Router();
const controller = require('../../controllers/adminOrdersController');

router.get('/', controller.list);
router.get('/:id', controller.detail);
router.put('/:id/ship', controller.ship);
router.put('/:id/refund', controller.refund);

module.exports = router;
