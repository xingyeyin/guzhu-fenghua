const express = require('express');
const buildingsController = require('../controllers/buildings.controller');
const { authenticateAdmin, authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', buildingsController.list);
router.post('/', authenticateAdmin, buildingsController.create);
router.get('/:id', buildingsController.getById);
router.put('/:id', authenticateAdmin, buildingsController.update);
router.delete('/:id', authenticateAdmin, buildingsController.remove);
router.post('/:id/visit', optionalAuth, buildingsController.recordVisit);

module.exports = router;
