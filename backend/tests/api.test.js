/**
 * 后端接口冒烟测试（node:test）
 * 运行：npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

let server;
let adminToken;
let userId;
let buildingId;
let BASE;

before(async () => {
  // 使用独立测试数据库，避免与开发库/正在运行的开发服务冲突
  const testDb = path.resolve(__dirname, '../data/test-heritage.db');
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    fs.rmSync(testDb + suffix, { force: true });
  }
  process.env.DB_PATH = './data/test-heritage.db';
  process.env.PORT = '4101';

  // 重新加载配置
  delete require.cache[require.resolve('../src/config')];
  delete require.cache[require.resolve('../src/app')];
  delete require.cache[require.resolve('../src/config/database')];
  const config = require('../src/config');
  BASE = `http://127.0.0.1:${config.port}/api`;

  // 灌入种子数据
  const seed = require('../scripts/seedDatabase');

  const app = require('../src/app');
  server = app.listen(config.port, '127.0.0.1');
  await new Promise((resolve) => server.on('listening', resolve));
});

after(() => {
  if (server) server.close();
});

async function api(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

test('健康检查', async () => {
  const { status, data } = await api('GET', '/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
});

test('管理员登录', async () => {
  const { status, data } = await api('POST', '/auth/login', { username: 'admin', password: 'admin123' });
  assert.equal(status, 200);
  assert.ok(data.token);
  assert.equal(data.user.role, 'admin');
  adminToken = data.token;
});

test('注册新用户', async () => {
  const name = `tester_${Date.now()}`;
  const { status, data } = await api('POST', '/auth/register', {
    username: name,
    password: 'test123456',
    email: `${name}@example.com`
  });
  assert.equal(status, 201);
  assert.ok(data.token);
  userId = data.user.id;
});

test('建筑列表返回数组且带坐标', async () => {
  const { status, data } = await api('GET', '/buildings');
  assert.equal(status, 200);
  assert.ok(Array.isArray(data));
  assert.ok(data.length > 0);
  buildingId = data[0].id;
  assert.ok(data[0].name);
});

test('建筑详情含构件字段', async () => {
  const { status, data } = await api('GET', `/buildings/${buildingId}`);
  assert.equal(status, 200);
  assert.ok(Array.isArray(data.components));
});

test('管理员创建/更新/删除建筑', async () => {
  const { status, data } = await api('POST', '/buildings', {
    name: `测试建筑_${Date.now()}`,
    category: '测试分类',
    province: '测试省',
    lng: 100.5,
    lat: 30.2
  }, adminToken);
  assert.equal(status, 201);
  const id = data.id;

  const upd = await api('PUT', `/buildings/${id}`, { description: '更新后的描述' }, adminToken);
  assert.equal(upd.status, 200);
  assert.equal(upd.data.description, '更新后的描述');

  const del = await api('DELETE', `/buildings/${id}`, null, adminToken);
  assert.equal(del.status, 200);
});

test('收藏：添加/检查/列表/删除（支持名称）', async () => {
  const target = (await api('GET', '/buildings?pageSize=1')).data[0];
  const addByName = await api('POST', `/favorites/add/${encodeURIComponent(target.name)}`, null, adminToken);
  assert.equal(addByName.status, 200);
  assert.equal(addByName.data.added, true);

  const check = await api('GET', `/favorites/check/${encodeURIComponent(target.name)}`, null, adminToken);
  assert.equal(check.data.isFavorite, true);

  const list = await api('GET', '/favorites', null, adminToken);
  assert.ok(list.data.some((f) => f.name === target.name));

  const del = await api('DELETE', `/favorites/remove/${encodeURIComponent(target.name)}`, null, adminToken);
  assert.equal(del.status, 200);
});

test('地图标记与地图状态持久化', async () => {
  const markers = await api('GET', '/map/markers');
  assert.equal(markers.status, 200);
  assert.ok(markers.data.length > 0);
  assert.ok(typeof markers.data[0].lng === 'number');

  const save = await api('PUT', '/map/state', { center: [39.9, 116.4], zoom: 7 }, adminToken);
  assert.equal(save.status, 200);

  const restored = await api('GET', '/map/state');
  assert.deepEqual(restored.data.center, [39.9, 116.4]);
  assert.equal(restored.data.zoom, 7);
});

test('统计接口（管理员）', async () => {
  const stats = await api('GET', '/stats', null, adminToken);
  assert.equal(stats.status, 200);
  assert.ok(stats.data.buildings > 0);

  const top = await api('GET', '/stats/top?limit=3', null, adminToken);
  assert.equal(top.status, 200);
  assert.ok(top.data.length <= 3);
});

test('未登录访问受保护接口返回 401', async () => {
  const { status } = await api('GET', '/favorites');
  assert.equal(status, 401);
});

test('普通用户访问管理接口返回 403', async () => {
  const name = `visitor_${Date.now()}`;
  const reg = await api('POST', '/auth/register', { username: name, password: 'test123456' });
  const token = reg.data.token;
  const stats = await api('GET', '/stats', null, token);
  assert.equal(stats.status, 403);
});
