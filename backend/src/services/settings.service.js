/**
 * 站点设置服务（图表/地图状态持久化）
 */
const settingModel = require('../models/setting.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const MAX_SETTING_SIZE = 1024 * 1024; // 单条配置最大 1MB

const settingsService = {
  get(key) {
    const value = settingModel.get(key);
    if (value === null) throw new ApiError(404, '配置项不存在');
    try {
      return { key, value: JSON.parse(value) };
    } catch {
      return { key, value };
    }
  },

  getRaw(key, fallback = null) {
    const value = settingModel.get(key);
    if (value === null) return fallback;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },

  set(key, value) {
    if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(key)) {
      throw new ApiError(400, '配置键格式不正确');
    }
    if (typeof value === 'string' && value.length > MAX_SETTING_SIZE) {
      throw new ApiError(400, '配置值过大');
    }
    if (typeof value === 'object' && JSON.stringify(value).length > MAX_SETTING_SIZE) {
      throw new ApiError(400, '配置值过大');
    }
    settingModel.set(key, value);
    logger.info('保存配置', { key });
    return this.get(key);
  }
};

module.exports = settingsService;
