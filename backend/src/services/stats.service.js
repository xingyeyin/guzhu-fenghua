/**
 * 统计图表数据服务
 * 所有图表数据由后端数据库实时计算，前端只负责渲染。
 */
const buildingModel = require('../models/building.model');
const visitLogModel = require('../models/visitLog.model');
const favoriteModel = require('../models/favorite.model');
const userModel = require('../models/user.model');

const statsService = {
  overview() {
    return {
      buildings: buildingModel.count(),
      users: userModel.count(),
      favorites: favoriteModel.countByBuilding().reduce((sum, item) => sum + item.total, 0),
      visits: visitLogModel.getStats().total,
      visitsToday: visitLogModel.getStats().today
    };
  },

  categories() {
    return buildingModel.groupByCategory();
  },

  provinces() {
    return buildingModel.groupByProvince();
  },

  topBuildings(limit = 10) {
    return visitLogModel.getTopBuildings(limit);
  },

  trend(days = 14) {
    return visitLogModel.getTrend(days);
  },

  buildingStats(buildingId) {
    return visitLogModel.getStats(buildingId);
  },

  favoriteRanking() {
    return favoriteModel.countByBuilding();
  }
};

module.exports = statsService;
