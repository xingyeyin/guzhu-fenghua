/**
 * api.js - 统一 API 客户端
 *
 * 职责：
 *  1. 统一 baseURL 与鉴权头
 *  2. 统一错误处理（网络错误 / HTTP 错误 / 业务错误）
 *  3. 提供 get/post/put/del 快捷方法
 *
 * 依赖：无（纯 fetch，兼容所有页面）
 */
(function (global) {
  "use strict";

  const API_BASE = (function () {
    if (typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)) {
      const port = window.location.port;
      if (port === "3001" || port === "443" || port === "80" || port === "") {
        return window.location.origin + "/api";
      }
    }
    return "http://localhost:3001/api";
  })();

  function getToken() {
    return localStorage.getItem("token") || "";
  }

  async function request(method, url, body, options = {}) {
    const headers = {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetch(url.startsWith("http") ? url : API_BASE + url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (error) {
      const err = new Error("网络连接失败，请检查后端服务是否启动");
      err.isNetworkError = true;
      throw err;
    }

    let data = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      const err = new Error((data && data.error) || `请求失败（${response.status}）`);
      err.status = response.status;
      err.details = data && data.details;
      err.data = data;
      throw err;
    }
    return data;
  }

  const api = {
    baseURL: API_BASE,
    getToken,
    get: (url, options) => request("GET", url, null, options),
    post: (url, body, options) => request("POST", url, body, options),
    put: (url, body, options) => request("PUT", url, body, options),
    del: (url, options) => request("DELETE", url, null, options)
  };

  global.API = api;
})(window);
