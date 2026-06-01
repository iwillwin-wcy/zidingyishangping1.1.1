'use strict';

const express = require('express');
const router = express.Router();
const controller = require('../../controllers/adminDashboardController');

router.get('/stats', controller.stats);

module.exports = router;
