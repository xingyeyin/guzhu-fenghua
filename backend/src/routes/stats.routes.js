const express = require('express');
const statsController = require('../controllers/stats.controller');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateAdmin);

router.get('/', statsController.overview);
router.get('/categories', statsController.categories);
router.get('/provinces', statsController.provinces);
router.get('/top', statsController.top);
router.get('/trend', statsController.trend);
router.get('/favorites-ranking', statsController.favoriteRanking);
router.get('/building/:id', statsController.buildingStats);

module.exports = router;
