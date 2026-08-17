/**
 * 通用 HTTP 代理服务（防 SSRF）
 * 用于 DeepSeek / 在线地图 API 等上游请求。
 */
const https = require('https');
const http = require('http');
const { isIP } = require('net');

const REQUEST_TIMEOUT_MS = 15000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

function isPrivateHost(hostname) {
  if (!hostname) return true;
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.localhost')) return true;
  if (isIP(lower)) {
    if (lower.includes(':')) return true;
    const parts = lower.split('.').map(Number);
    if (parts.length === 4) {
      const [a, b] = parts;
      if (a === 10) return true;
      if (a === 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
      if (a === 0 || a === 100 && b >= 64 && b <= 127) return true;
    }
  }
  return false;
}

function requestTarget(urlStr, method = 'GET', headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      target = new URL(urlStr);
    } catch {
      return reject(new Error('无效的 URL'));
    }
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      return reject(new Error('仅支持 http/https 协议'));
    }
    if (target.username || target.password) {
      return reject(new Error('URL 不允许包含账号信息'));
    }
    if (isPrivateHost(target.hostname)) {
      return reject(new Error('不允许访问内网地址'));
    }

    const lib = target.protocol === 'https:' ? https : http;
    const options = {
      hostname: target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : 80),
      path: target.pathname + target.search,
      method,
      headers
    };

    const req = lib.request(options, (res) => {
      const chunks = [];
      let received = 0;
      res.on('data', (chunk) => {
        received += chunk.length;
        if (received > MAX_RESPONSE_BYTES) {
          req.destroy(new Error('上游响应过大'));
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, headers: res.headers, data: Buffer.concat(chunks) });
      });
    });

    req.setTimeout(REQUEST_TIMEOUT_MS, () => req.destroy(new Error('上游请求超时')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

module.exports = { requestTarget, isPrivateHost };
