'use strict';

const express = require('express');
const cartController = require('../controllers/cartController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', cartController.list);
router.post('/', cartController.addOrUpdate);
router.put('/:goodsId', cartController.updateQty);
router.delete('/clear', cartController.clear);
router.delete('/:goodsId', cartController.remove);

module.exports = router;
