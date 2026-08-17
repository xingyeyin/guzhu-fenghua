const express = require('express');
const exportController = require('../controllers/export.controller');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateAdmin);
router.get('/:type', exportController.exportTable);

module.exports = router;
