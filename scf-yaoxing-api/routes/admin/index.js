'use strict';

const express = require('express');
const { authenticateAdmin } = require('../../middleware/authenticateAdmin');

const router = express.Router();

router.use(authenticateAdmin);

router.use('/dashboard', require('./dashboard'));
router.use('/goods', require('./goods'));
router.use('/orders', require('./orders'));
router.use('/users', require('./users'));
router.use('/community', require('./community'));

router.use((req, res) => {
  res.status(404).json({ code: 404, msg: 'Not Found', data: null });
});

module.exports = router;
