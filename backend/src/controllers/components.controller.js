/**
 * 构件接口控制器
 */
const componentService = require('../services/component.service');
const asyncHandler = require('../utils/asyncHandler');

exports.listByBuilding = asyncHandler(async (req, res) => {
  res.json(componentService.listByBuilding(Number(req.params.buildingId)));
});

exports.getById = asyncHandler(async (req, res) => {
  res.json(componentService.getById(Number(req.params.id)));
});

exports.create = asyncHandler(async (req, res) => {
  const component = componentService.create(req.body, req.userId);
  res.status(201).json(component);
});

exports.update = asyncHandler(async (req, res) => {
  const component = componentService.update(Number(req.params.id), req.body, req.userId);
  res.json(component);
});

exports.remove = asyncHandler(async (req, res) => {
  res.json(componentService.remove(Number(req.params.id), req.userId));
});
