const express = require('express');
const espController = require('../controllers/esp.controller');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/status', espController.status);
router.post('/chat', espController.chat);

router.use(authenticateAdmin);
router.get('/devices', espController.devices);
router.get('/conversations/:deviceId', espController.conversations);
router.post('/send/:deviceId', espController.send);
router.post('/tts', espController.tts);
router.get('/knowledge', espController.knowledgeList);
router.post('/knowledge', espController.knowledgeCreate);
router.put('/knowledge/:id', espController.knowledgeUpdate);
router.delete('/knowledge/:id', espController.knowledgeDelete);

module.exports = router;
