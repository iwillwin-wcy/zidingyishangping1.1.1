'use strict';

const express = require('express');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', userController.login);
router.get('/me', requireAuth, userController.me);
router.put('/profile', requireAuth, userController.updateProfile);
router.get('/addresses', requireAuth, userController.listAddresses);
router.post('/addresses', requireAuth, userController.createAddress);
router.put('/addresses/:id', requireAuth, userController.updateAddress);
router.delete('/addresses/:id', requireAuth, userController.deleteAddress);

module.exports = router;
