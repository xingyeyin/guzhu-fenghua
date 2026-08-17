/**
 * 认证业务逻辑：注册、登录、令牌签发与校验
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const userModel = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const SALT_ROUNDS = 10;

function generateToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
}

function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    email: user.email || '',
    role: user.role,
    created_at: user.created_at
  };
}

function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch {
    return null;
  }
}

async function register({ username, password, email }) {
  const name = String(username || '').trim();
  if (name.length < 2 || name.length > 50) {
    throw new ApiError(400, '用户名长度需在 2-50 个字符之间');
  }
  if (!password || String(password).length < 6) {
    throw new ApiError(400, '密码长度不能少于 6 位');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, '邮箱格式不正确');
  }
  if (userModel.findByUsername(name)) {
    throw new ApiError(400, '用户名已存在');
  }
  if (email && userModel.findByEmail(email)) {
    throw new ApiError(400, '邮箱已被注册');
  }

  const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);
  const id = userModel.create({ username: name, email: email || null, passwordHash, role: 'visitor' });
  const user = userModel.findById(id);
  logger.info('新用户注册', { id, username: name });
  return { token: generateToken(user), user: toPublicUser(user) };
}

async function login({ username, password }) {
  const user = userModel.findByUsername(String(username || '').trim());
  if (!user) {
    throw new ApiError(401, '用户名或密码错误');
  }
  const ok = await bcrypt.compare(String(password || ''), user.password_hash);
  if (!ok) {
    throw new ApiError(401, '用户名或密码错误');
  }
  logger.info('用户登录', { id: user.id, username: user.username });
  return { token: generateToken(user), user: toPublicUser(user) };
}

function getProfile(userId) {
  const user = userModel.findById(userId);
  if (!user) throw new ApiError(401, '用户不存在');
  return toPublicUser(user);
}

module.exports = {
  register,
  login,
  getProfile,
  verifyToken,
  generateToken,
  toPublicUser
};
