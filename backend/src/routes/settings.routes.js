const express = require('express');
const settingsController = require('../controllers/settings.controller');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/:key', settingsController.get);
router.put('/:key', authenticateToken, settingsController.set);

module.exports = router;
