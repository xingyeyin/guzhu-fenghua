/**
 * 地图服务：标记数据 + 地图状态持久化
 * “图表地图保存后端位置”：地图中心点/缩放/选中标记保存到后端，跨设备一致。
 */
const buildingModel = require('../models/building.model');
const settingsService = require('./settings.service');

const DEFAULT_MAP_STATE = {
  center: [35.0, 108.0],
  zoom: 4,
  rotation: 0,
  selectedBuildingId: null
};

const mapService = {
  getMarkers() {
    return buildingModel.findMarkers();
  },

  getMapState() {
    const saved = settingsService.getRaw('map.state', null);
    return { ...DEFAULT_MAP_STATE, ...(saved || {}) };
  },

  saveMapState(state, operatorId) {
    const clean = {
      center: Array.isArray(state.center) && state.center.length === 2
        ? state.center.map(Number)
        : DEFAULT_MAP_STATE.center,
      zoom: Number.isFinite(Number(state.zoom)) ? Number(state.zoom) : DEFAULT_MAP_STATE.zoom,
      rotation: Number.isFinite(Number(state.rotation)) ? Number(state.rotation) : DEFAULT_MAP_STATE.rotation,
      selectedBuildingId: state.selectedBuildingId || null
    };
    settingsService.set('map.state', clean);
    return clean;
  },

  /** 图表配置示例：ECharts 主题/布局持久化 */
  getChartState(key = 'charts.dashboard') {
    return settingsService.getRaw(key, null);
  },

  saveChartState(key, value, operatorId) {
    settingsService.set(key, value);
    return value;
  }
};

module.exports = mapService;
