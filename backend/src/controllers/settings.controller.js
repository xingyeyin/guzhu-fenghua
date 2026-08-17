/**
 * 站点设置接口控制器
 */
const settingsService = require('../services/settings.service');
const asyncHandler = require('../utils/asyncHandler');

exports.get = asyncHandler(async (req, res) => {
  res.json(settingsService.get(req.params.key));
});

exports.set = asyncHandler(async (req, res) => {
  res.json(settingsService.set(req.params.key, req.body.value));
});
