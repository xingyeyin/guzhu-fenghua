/**
 * favorites.js - 收藏管理模块（后端持久化 + 本地兜底）
 *
 * 兼容旧版同步 API（isFavorited / addFavorite / removeFavorite 等），
 * 登录用户的操作会同步到后端数据库（跨设备一致），
 * 未登录或后端不可用时自动降级为 localStorage，不影响离线演示。
 *
 * 依赖：auth.js（window.Auth）；请求逻辑自包含，无需额外引入 api.js
 */
(function (global) {
  "use strict";

  const STORAGE_PREFIX = "gujian_fav_";
  const SYNC_EVENT = "gujian:favorites-synced";
  const API_BASE = (function () {
    if (typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)) {
      const port = window.location.port;
      if (port === "3001" || port === "443" || port === "80" || port === "") {
        return window.location.origin + "/api";
      }
    }
    return "http://localhost:3001/api";
  })();

  async function apiRequest(method, path) {
    const token = localStorage.getItem("token") || "";
    const res = await fetch(API_BASE + path, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) {
      throw new Error(`API ${res.status}`);
    }
    return res.json();
  }

  function favKey(userId) {
    return STORAGE_PREFIX + userId;
  }

  function readLocal(userId) {
    if (!userId) return [];
    try {
      const stored = localStorage.getItem(favKey(userId));
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  function writeLocal(userId, list) {
    if (!userId) return;
    try {
      localStorage.setItem(favKey(userId), JSON.stringify(list));
    } catch {
      // 存储不可用时忽略
    }
  }

  function normalizeItem(item) {
    return {
      id: item.id != null ? String(item.id) : (item.name || ""),
      name: item.name || "",
      type: item.type || "古建筑",
      date: item.date || item.favorited_at || new Date().toLocaleString()
    };
  }

  /** 后端返回的收藏行（数字 id）→ 本地缓存条目（以名称为 id，兼容页面 isFavorited 调用） */
  function toLocalEntry(row) {
    return {
      id: row.name,
      name: row.name,
      type: "古建筑",
      date: row.favorited_at || new Date().toLocaleString()
    };
  }

  function isLoggedIn(userId) {
    const user = global.Auth && global.Auth.getCurrentUser();
    return Boolean(user && (userId === undefined || user.id === userId));
  }

  /** 同步后端收藏到本地缓存，并触发页面刷新 */
  async function syncFromBackend(userId) {
    if (!isLoggedIn(userId)) return;
    try {
      const rows = await apiRequest("GET", "/favorites");
      if (Array.isArray(rows)) {
        writeLocal(userId, rows.map(toLocalEntry));
        global.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { userId } }));
        // 兼容详情页：重新计算收藏按钮状态
        if (typeof global.updateFavUI === "function") {
          try { global.updateFavUI(); } catch (e) { /* 忽略页面差异 */ }
        }
      }
    } catch (e) {
      // 后端不可用时保留本地数据
    }
  }

  function getFavorites(userId) {
    return readLocal(userId);
  }

  function addFavorite(userId, item) {
    if (!userId || !item) return false;
    const entry = normalizeItem(item);
    const list = readLocal(userId);
    if (!list.some((i) => String(i.id) === String(entry.id))) {
      list.push(entry);
      writeLocal(userId, list);
    }
    // 已登录 → 同步到后端（按名称/id 解析）
    if (isLoggedIn(userId)) {
      apiRequest("POST", `/favorites/add/${encodeURIComponent(entry.id)}`).catch(() => {});
    }
    return true;
  }

  function removeFavorite(userId, id) {
    if (!userId) return false;
    const list = readLocal(userId);
    const newList = list.filter((item) => String(item.id) !== String(id));
    if (newList.length === list.length) return false;
    writeLocal(userId, newList);
    if (isLoggedIn(userId)) {
      apiRequest("DELETE", `/favorites/remove/${encodeURIComponent(id)}`).catch(() => {});
    }
    return true;
  }

  function isFavorited(userId, id) {
    return readLocal(userId).some((item) => String(item.id) === String(id));
  }

  function getCurrentUserFavorites() {
    const user = global.Auth && global.Auth.getCurrentUser();
    return user ? getFavorites(user.id) : [];
  }

  function addCurrentUserFavorite(item) {
    const user = global.Auth && global.Auth.getCurrentUser();
    return user ? addFavorite(user.id, item) : false;
  }

  function removeCurrentUserFavorite(id) {
    const user = global.Auth && global.Auth.getCurrentUser();
    return user ? removeFavorite(user.id, id) : false;
  }

  // 页面加载后：若已登录，从后端拉取收藏合并到本地
  function init() {
    function trySync() {
      const user = global.Auth && global.Auth.getCurrentUser();
      if (user) syncFromBackend(user.id);
    }
    document.addEventListener("DOMContentLoaded", () => {
      // 兼容 auth.js 异步恢复登录态：事件驱动 + 轮询兜底
      global.document.addEventListener("gujian:auth-ready", trySync);
      [300, 1200, 3000].forEach((delay) => setTimeout(trySync, delay));
    });
  }

  global.FavoritesManager = {
    getFavorites,
    addFavorite,
    removeFavorite,
    isFavorited,
    getCurrentUserFavorites,
    addCurrentUserFavorite,
    removeCurrentUserFavorite,
    syncFromBackend,
    STORAGE_PREFIX
  };

  init();
})(window);
