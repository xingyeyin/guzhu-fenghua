/**
 * 地图接口控制器
 */
const mapService = require('../services/map.service');
const asyncHandler = require('../utils/asyncHandler');

exports.getMarkers = asyncHandler(async (req, res) => {
  res.json(mapService.getMarkers());
});

exports.getMapState = asyncHandler(async (req, res) => {
  res.json(mapService.getMapState());
});

exports.saveMapState = asyncHandler(async (req, res) => {
  const state = mapService.saveMapState(req.body || {}, req.userId);
  res.json({ message: '地图状态已保存到后端', state });
});

exports.getChartState = asyncHandler(async (req, res) => {
  const key = req.params.key || 'charts.dashboard';
  res.json({ key, value: mapService.getChartState(key) });
});

exports.saveChartState = asyncHandler(async (req, res) => {
  const key = req.params.key || 'charts.dashboard';
  const value = mapService.saveChartState(key, req.body.value, req.userId);
  res.json({ message: '图表配置已保存到后端', key, value });
});
