/**
 * 收藏接口控制器
 */
const favoriteService = require('../services/favorite.service');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  res.json(favoriteService.list(req.userId));
});

exports.add = asyncHandler(async (req, res) => {
  // buildingId 兼容数字 id 与中文名称（详情页以名称为 id）
  const result = favoriteService.add(req.userId, req.params.buildingId);
  res.json({ message: result.added ? '添加收藏成功' : '已添加收藏', ...result });
});

exports.remove = asyncHandler(async (req, res) => {
  favoriteService.remove(req.userId, req.params.buildingId);
  res.json({ message: '取消收藏成功' });
});

exports.check = asyncHandler(async (req, res) => {
  res.json(favoriteService.check(req.userId, req.params.buildingId));
});
