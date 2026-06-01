'use strict';

const express = require('express');
const orderController = require('../controllers/orderController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/', orderController.create);
router.get('/', orderController.list);
router.get('/:id', orderController.detail);

module.exports = router;
