/**
 * API 路由统一注册
 */
const express = require('express');
const authRoutes = require('./auth.routes');
const buildingsRoutes = require('./buildings.routes');
const componentsRoutes = require('./components.routes');
const favoritesRoutes = require('./favorites.routes');
const statsRoutes = require('./stats.routes');
const mapRoutes = require('./map.routes');
const settingsRoutes = require('./settings.routes');
const exportRoutes = require('./export.routes');
const espRoutes = require('./esp.routes');
const proxyRoutes = require('./proxy.routes');
const uploadRoutes = require('./upload.routes');
const usersRoutes = require('./users.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: '古筑风华后端服务运行正常', timestamp: new Date().toISOString() });
});

router.get('/test', (req, res) => {
  res.json({ success: true, message: '测试接口正常', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/buildings', buildingsRoutes);
router.use('/components', componentsRoutes);
router.use('/favorites', favoritesRoutes);
router.use('/stats', statsRoutes);
router.use('/map', mapRoutes);
router.use('/settings', settingsRoutes);
router.use('/export', exportRoutes);
router.use('/esp-agent', espRoutes);
router.use('/proxy', proxyRoutes);
router.use('/upload', uploadRoutes);
router.use('/users', usersRoutes);

module.exports = router;
