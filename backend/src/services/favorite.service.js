/**
 * 收藏业务逻辑（网页端收藏持久化到后端数据库）
 */
const favoriteModel = require('../models/favorite.model');
const buildingModel = require('../models/building.model');
const ApiError = require('../utils/ApiError');

const favoriteService = {
  list(userId) {
    return favoriteModel.findByUserId(userId);
  },

  /**
   * 兼容名称/数字 id 两种标识：前端详情页以建筑名为 id，
   * 管理后台与个人中心使用数字 id。
   */
  resolveBuilding(buildingId) {
    const numeric = Number(buildingId);
    if (Number.isInteger(numeric) && numeric > 0) {
      const byId = buildingModel.findById(numeric);
      if (byId) return byId;
    }
    const byName = buildingModel.findByName(String(buildingId));
    return byName || null;
  },

  add(userId, buildingId) {
    const building = this.resolveBuilding(buildingId);
    if (!building) throw new ApiError(404, '建筑不存在');
    const changed = favoriteModel.add(userId, building.id);
    return { added: changed > 0 };
  },

  remove(userId, buildingId) {
    const building = this.resolveBuilding(buildingId);
    if (!building) throw new ApiError(404, '建筑不存在');
    const changed = favoriteModel.remove(userId, building.id);
    if (changed === 0) throw new ApiError(404, '收藏不存在');
    return { removed: true };
  },

  check(userId, buildingId) {
    const building = this.resolveBuilding(buildingId);
    if (!building) return { isFavorite: false };
    return { isFavorite: favoriteModel.isFavorite(userId, building.id) };
  }
};

module.exports = favoriteService;
