const express = require('express');
const uploadController = require('../controllers/upload.controller');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateAdmin, uploadController.single, uploadController.handle);

module.exports = router;
