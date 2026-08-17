/**
 * 构件业务逻辑
 */
const componentModel = require('../models/component.model');
const buildingModel = require('../models/building.model');
const adminLogModel = require('../models/adminLog.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const componentService = {
  getById(id) {
    const component = componentModel.findById(id);
    if (!component) throw new ApiError(404, '构件不存在');
    return component;
  },

  listByBuilding(buildingId) {
    return componentModel.findByBuildingId(buildingId);
  },

  create(data, operatorId) {
    if (!data.name || !data.building_id) {
      throw new ApiError(400, '构件名称和所属建筑不能为空');
    }
    if (!buildingModel.findById(data.building_id)) {
      throw new ApiError(404, '所属建筑不存在');
    }
    const id = componentModel.create(data);
    adminLogModel.create({ user_id: operatorId, action: 'create', target_table: 'components', target_id: id, content: data.name });
    logger.info('创建构件', { id, name: data.name });
    return componentModel.findById(id);
  },

  update(id, data, operatorId) {
    if (!componentModel.findById(id)) throw new ApiError(404, '构件不存在');
    componentModel.update(id, data);
    adminLogModel.create({ user_id: operatorId, action: 'update', target_table: 'components', target_id: id, content: JSON.stringify(data) });
    logger.info('更新构件', { id });
    return componentModel.findById(id);
  },

  remove(id, operatorId) {
    if (!componentModel.findById(id)) throw new ApiError(404, '构件不存在');
    componentModel.remove(id);
    adminLogModel.create({ user_id: operatorId, action: 'delete', target_table: 'components', target_id: id });
    logger.info('删除构件', { id });
    return { id };
  }
};

module.exports = componentService;
