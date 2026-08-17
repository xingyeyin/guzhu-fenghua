const express = require('express');
const proxyController = require('../controllers/proxy.controller');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.use(createRateLimiter({ windowMs: 60000, max: 30 }));
router.post('/deepseek', proxyController.deepseek);
router.post('/map', proxyController.map);

module.exports = router;
