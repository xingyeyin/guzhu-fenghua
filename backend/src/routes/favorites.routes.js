const express = require('express');
const favoritesController = require('../controllers/favorites.controller');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', favoritesController.list);
router.post('/add/:buildingId', favoritesController.add);
router.delete('/remove/:buildingId', favoritesController.remove);
router.get('/check/:buildingId', favoritesController.check);

module.exports = router;
