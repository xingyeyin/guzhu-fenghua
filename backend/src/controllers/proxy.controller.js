/**
 * 代理接口控制器（DeepSeek / 在线地图）
 */
const config = require('../config');
const proxyService = require('../services/proxy.service');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

exports.deepseek = asyncHandler(async (req, res) => {
  if (!config.deepseekApiKey || config.deepseekApiKey.includes('your_')) {
    throw new ApiError(500, 'DeepSeek API 密钥未配置');
  }
  const body = JSON.stringify(req.body || {});
  const result = await proxyService.requestTarget(
    'https://api.deepseek.com/chat/completions',
    'POST',
    {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.deepseekApiKey}`,
      'Content-Length': Buffer.byteLength(body)
    },
    body
  );
  res.status(result.statusCode);
  if (result.headers['content-type']?.includes('application/json')) {
    try {
      return res.json(JSON.parse(result.data.toString('utf8')));
    } catch {
      // 解析失败按原文返回
    }
  }
  res.send(result.data);
});

exports.map = asyncHandler(async (req, res) => {
  if (!config.mapApiKey || config.mapApiKey.includes('your_')) {
    throw new ApiError(500, '地图 API 密钥未配置');
  }
  let targetUrl;
  try {
    targetUrl = new URL(req.body.url || '');
  } catch {
    throw new ApiError(400, '无效的 URL');
  }
  if (!targetUrl.searchParams.has('key')) {
    targetUrl.searchParams.set('key', config.mapApiKey);
  }
  const result = await proxyService.requestTarget(targetUrl.toString(), 'GET', {
    'User-Agent': 'guzhu-fenghua'
  });
  res.status(result.statusCode);
  res.setHeader('Content-Type', result.headers['content-type'] || 'application/octet-stream');
  res.send(result.data);
});
