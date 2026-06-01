'use strict';

const express = require('express');
const aiController = require('../controllers/aiController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/config/generate', aiController.generateConfig);
router.post('/pattern/generate', aiController.generatePattern);
router.post('/model/generate', aiController.generateModel);
router.get('/result/:taskId', aiController.getResult);

module.exports = router;
