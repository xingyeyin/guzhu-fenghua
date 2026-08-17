/**
 * ESP32 古建筑 AI 智能体服务
 * - TCP 服务器：接收设备注册/心跳/语音/文字消息
 * - 消息处理：本地知识库 → 数据库 → DeepSeek
 */
const net = require('net');
const config = require('../config');
const deviceModel = require('../models/device.model');
const db = require('../config/database');
const knowledgeService = require('./knowledge.service');
const logger = require('../utils/logger');

let tcpServer = null;
const clients = new Map(); // deviceId -> socket

function startTcpServer() {
  if (tcpServer) return tcpServer;

  tcpServer = net.createServer((socket) => {
    logger.info('ESP32 设备连接', { remote: socket.remoteAddress });
    let deviceId = null;
    let buffer = '';

    socket.on('data', async (data) => {
      buffer += data.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          await handleTcpMessage(socket, line, deviceId, (newId) => {
            deviceId = newId;
            if (deviceId) {
              clients.set(deviceId, socket);
              logger.info('ESP32 设备注册', { deviceId });
            }
          });
        } catch (error) {
          logger.error('ESP32 消息处理失败', { error: error.message });
        }
      }
    });

    socket.on('close', () => {
      if (deviceId) {
        clients.delete(deviceId);
        deviceModel.updateStatus(deviceId, 'offline');
        logger.info('ESP32 设备断开', { deviceId });
      }
    });

    socket.on('error', (err) => {
      if (deviceId) clients.delete(deviceId);
      logger.error('ESP32 TCP 连接错误', { error: err.message });
    });
  });

  tcpServer.on('error', (err) => {
    logger.error('ESP32 TCP 服务器错误', { error: err.message });
  });

  tcpServer.listen(config.espTcpPort, () => {
    logger.info(`ESP32 TCP 服务器已启动，端口 ${config.espTcpPort}`);
  });

  return tcpServer;
}

async function handleTcpMessage(socket, message, deviceId, onRegister) {
  const parts = message.split('|');
  const type = parts[0];

  switch (type) {
    case 'REGISTER': {
      const regId = parts[1];
      const regName = parts[2] || '未知设备';
      onRegister(regId);
      deviceModel.upsert({ device_id: regId, device_name: regName, status: 'online' });
      break;
    }
    case 'VOICE': {
      const voiceId = parts[1];
      db.prepare("INSERT INTO esp_conversations (device_id, message_type, content) VALUES (?, 'voice', ?)")
        .run(voiceId || deviceId, '[语音数据]');
      socket.write('ACK|VOICE_RECEIVED\n');
      break;
    }
    case 'HEARTBEAT': {
      const hbId = parts[1];
      const status = parts[2] || 'OK';
      deviceModel.updateStatus(hbId, status === 'OK' ? 'online' : status);
      socket.write('HEARTBEAT_ACK|OK\n');
      break;
    }
    case 'TEXT': {
      const textId = parts[1];
      const content = parts.slice(2).join('|');
      db.prepare("INSERT INTO esp_conversations (device_id, message_type, content) VALUES (?, 'user', ?)")
        .run(textId || deviceId, content);
      const { answer } = await knowledgeService.chat(content);
      socket.write(`TEXT|${answer}\n`);
      db.prepare("INSERT INTO esp_conversations (device_id, message_type, content) VALUES (?, 'assistant', ?)")
        .run(textId || deviceId, answer);
      break;
    }
    default:
      logger.debug('未知 ESP32 消息类型', { type });
  }
}

function sendToDevice(deviceId, message) {
  const socket = clients.get(deviceId);
  if (!socket || !socket.writable) return false;
  socket.write(`TEXT|${message}\n`);
  db.prepare("INSERT INTO esp_conversations (device_id, message_type, content) VALUES (?, 'assistant', ?)")
    .run(deviceId, message);
  return true;
}

function getStatus() {
  return {
    tcpServerRunning: Boolean(tcpServer && tcpServer.listening),
    onlineDevices: clients.size,
    port: config.espTcpPort,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  startTcpServer,
  sendToDevice,
  getStatus,
  handleTcpMessage
};
