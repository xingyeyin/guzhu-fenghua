const express = require('express');
const mapController = require('../controllers/map.controller');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 标记数据与地图状态：读取公开，保存需登录
router.get('/markers', mapController.getMarkers);
router.get('/state', mapController.getMapState);
router.put('/state', authenticateToken, mapController.saveMapState);

// 图表配置持久化：保存需登录
router.get('/charts/:key', mapController.getChartState);
router.put('/charts/:key', authenticateToken, mapController.saveChartState);

module.exports = router;
