/**
 * 统计图表接口控制器
 */
const statsService = require('../services/stats.service');
const asyncHandler = require('../utils/asyncHandler');

exports.overview = asyncHandler(async (req, res) => {
  res.json(statsService.overview());
});

exports.categories = asyncHandler(async (req, res) => {
  res.json(statsService.categories());
});

exports.provinces = asyncHandler(async (req, res) => {
  res.json(statsService.provinces());
});

exports.top = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  res.json(statsService.topBuildings(limit));
});

exports.trend = asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(1, Number.parseInt(req.query.days, 10) || 14));
  res.json(statsService.trend(days));
});

exports.buildingStats = asyncHandler(async (req, res) => {
  res.json(statsService.buildingStats(Number(req.params.id)));
});

exports.favoriteRanking = asyncHandler(async (req, res) => {
  res.json(statsService.favoriteRanking());
});
