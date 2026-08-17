/**
 * 古建筑业务逻辑
 */
const buildingModel = require('../models/building.model');
const componentModel = require('../models/component.model');
const visitLogModel = require('../models/visitLog.model');
const adminLogModel = require('../models/adminLog.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

function validateBuilding(data, { partial = false } = {}) {
  const errors = [];
  if (!partial || data.name !== undefined) {
    if (!data.name || String(data.name).trim().length === 0) {
      errors.push('name 不能为空');
    }
  }
  if (data.lng !== undefined && data.lng !== null && (Number.isNaN(Number(data.lng)) || Number(data.lng) < -180 || Number(data.lng) > 180)) {
    errors.push('lng 必须是 -180~180 之间的数字');
  }
  if (data.lat !== undefined && data.lat !== null && (Number.isNaN(Number(data.lat)) || Number(data.lat) < -90 || Number(data.lat) > 90)) {
    errors.push('lat 必须是 -90~90 之间的数字');
  }
  if (errors.length > 0) {
    throw new ApiError(400, '建筑数据校验失败', errors);
  }
}

const buildingService = {
  list(query) {
    const { category, province, keyword } = query;
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const pageSize = Math.min(200, Math.max(1, Number.parseInt(query.pageSize, 10) || 50));
    const offset = (page - 1) * pageSize;
    const rows = buildingModel.findAll({ category, province, keyword, offset, limit: pageSize });
    const total = buildingModel.count({ category, province, status: 'active' });
    return {
      items: rows,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) }
    };
  },

  getById(id) {
    const building = buildingModel.findById(id);
    if (!building) throw new ApiError(404, '建筑不存在');
    const components = componentModel.findByBuildingId(id);
    return { ...building, components };
  },

  create(data, operatorId) {
    validateBuilding(data);
    if (buildingModel.findByName(data.name)) {
      throw new ApiError(409, '同名建筑已存在');
    }
    const id = buildingModel.create(data);
    if (operatorId) {
      adminLogModel.create({ user_id: operatorId, action: 'create', target_table: 'buildings', target_id: id, content: data.name });
    }
    logger.info('创建建筑', { id, name: data.name, operatorId });
    return buildingModel.findById(id);
  },

  update(id, data, operatorId) {
    validateBuilding(data, { partial: true });
    const existing = buildingModel.findById(id);
    if (!existing) throw new ApiError(404, '建筑不存在');
    if (data.name && data.name !== existing.name && buildingModel.findByName(data.name)) {
      throw new ApiError(409, '同名建筑已存在');
    }
    buildingModel.update(id, data);
    if (operatorId) {
      adminLogModel.create({ user_id: operatorId, action: 'update', target_table: 'buildings', target_id: id, content: JSON.stringify(data) });
    }
    logger.info('更新建筑', { id, operatorId });
    return buildingModel.findById(id);
  },

  remove(id, operatorId) {
    const existing = buildingModel.findById(id);
    if (!existing) throw new ApiError(404, '建筑不存在');
    buildingModel.remove(id);
    if (operatorId) {
      adminLogModel.create({ user_id: operatorId, action: 'delete', target_table: 'buildings', target_id: id, content: existing.name });
    }
    logger.info('删除建筑', { id, name: existing.name, operatorId });
    return { id };
  },

  recordVisit({ buildingId, userId, pageUrl, ip, userAgent }) {
    if (!buildingModel.findById(buildingId)) {
      throw new ApiError(404, '建筑不存在');
    }
    return visitLogModel.create({
      user_id: userId,
      building_id: buildingId,
      page_url: pageUrl,
      ip_address: ip,
      user_agent: userAgent
    });
  }
};

module.exports = buildingService;
