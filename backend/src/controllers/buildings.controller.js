/**
 * 古建筑接口控制器
 */
const buildingService = require('../services/building.service');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  // 兼容旧前端契约：默认返回数组；显式传入 page 时才返回分页对象
  const { items, pagination } = buildingService.list(req.query);
  res.setHeader('X-Total-Count', String(pagination.total));
  if (req.query.page) {
    return res.json({ items, pagination });
  }
  res.json(items);
});

exports.getById = asyncHandler(async (req, res) => {
  res.json(buildingService.getById(Number(req.params.id)));
});

exports.create = asyncHandler(async (req, res) => {
  const building = buildingService.create(req.body, req.userId);
  res.status(201).json(building);
});

exports.update = asyncHandler(async (req, res) => {
  const building = buildingService.update(Number(req.params.id), req.body, req.userId);
  res.json(building);
});

exports.remove = asyncHandler(async (req, res) => {
  res.json(buildingService.remove(Number(req.params.id), req.userId));
});

exports.recordVisit = asyncHandler(async (req, res) => {
  const id = buildingService.recordVisit({
    buildingId: Number(req.params.id),
    userId: req.userId,
    pageUrl: req.body.page_url,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  res.json({ message: '访问记录成功', id });
});
