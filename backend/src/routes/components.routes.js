const express = require('express');
const componentsController = require('../controllers/components.controller');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/building/:buildingId', componentsController.listByBuilding);
router.get('/:id', componentsController.getById);
router.post('/', authenticateAdmin, componentsController.create);
router.put('/:id', authenticateAdmin, componentsController.update);
router.delete('/:id', authenticateAdmin, componentsController.remove);

module.exports = router;
