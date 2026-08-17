/**
 * ESP32 智能体 HTTP 接口控制器
 */
const espService = require('../services/esp.service');
const knowledgeModel = require('../models/knowledge.model');
const knowledgeService = require('../services/knowledge.service');
const db = require('../config/database');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

exports.status = asyncHandler(async (req, res) => {
  res.json(espService.getStatus());
});

exports.devices = asyncHandler(async (req, res) => {
  const deviceModel = require('../models/device.model');
  res.json(deviceModel.findAll());
});

exports.conversations = asyncHandler(async (req, res) => {
  const rows = db
    .prepare('SELECT * FROM esp_conversations WHERE device_id = ? ORDER BY id DESC LIMIT 100')
    .all(req.params.deviceId);
  res.json(rows);
});

exports.send = asyncHandler(async (req, res) => {
  const { message } = req.body;
  if (!message) throw new ApiError(400, '消息不能为空');
  const ok = espService.sendToDevice(req.params.deviceId, message);
  if (!ok) throw new ApiError(404, '设备不在线');
  res.json({ success: true, message: '消息已发送' });
});

exports.tts = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) throw new ApiError(400, '文本不能为空');
  const http = require('http');
  const query = encodeURIComponent(text);
  const options = {
    hostname: 'tts.baidu.com',
    path: `/text2audio?lan=zh&ie=UTF-8&spd=5&text=${query}`,
    method: 'GET',
    timeout: 8000
  };
  res.setHeader('Content-Type', 'audio/mp3');
  const ttsRequest = http.get(options, (ttsRes) => {
    if (ttsRes.statusCode === 200) {
      ttsRes.pipe(res);
    } else {
      res.status(502).json({ error: 'TTS 服务暂时不可用' });
    }
  });
  ttsRequest.on('timeout', () => ttsRequest.destroy());
  ttsRequest.on('error', () => {
    if (!res.headersSent) res.status(502).json({ error: 'TTS 服务暂时不可用' });
  });
});

exports.knowledgeList = asyncHandler(async (req, res) => {
  res.json(knowledgeModel.findAll());
});

exports.knowledgeCreate = asyncHandler(async (req, res) => {
  const { question, answer, category } = req.body;
  if (!question || !answer) throw new ApiError(400, '问题和答案不能为空');
  const id = knowledgeModel.create({ question, answer, category });
  res.status(201).json({ id, message: '添加成功' });
});

exports.knowledgeUpdate = asyncHandler(async (req, res) => {
  const { question, answer, category } = req.body;
  if (!question || !answer) throw new ApiError(400, '问题和答案不能为空');
  const changed = knowledgeModel.update(Number(req.params.id), { question, answer, category });
  if (changed === 0) throw new ApiError(404, '知识条目不存在');
  res.json({ message: '更新成功' });
});

exports.knowledgeDelete = asyncHandler(async (req, res) => {
  const changed = knowledgeModel.remove(Number(req.params.id));
  if (changed === 0) throw new ApiError(404, '知识条目不存在');
  res.json({ message: '删除成功' });
});

exports.chat = asyncHandler(async (req, res) => {
  const { message } = req.body;
  if (!message) throw new ApiError(400, '消息不能为空');
  const result = await knowledgeService.chat(message);
  res.json(result);
});
