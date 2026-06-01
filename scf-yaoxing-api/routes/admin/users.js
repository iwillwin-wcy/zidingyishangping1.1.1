'use strict';

const express = require('express');
const router = express.Router();
const controller = require('../../controllers/adminUsersController');

router.get('/', controller.list);
router.get('/:id', controller.detail);
router.put('/:id/status', controller.updateStatus);
router.put('/:id/role', controller.updateRole);

module.exports = router;
