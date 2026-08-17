/**
 * 数据入库脚本
 *
 * 数据来源：
 *  1. frontend/data/buildings_info.json —— 建筑图文内容
 *  2. frontend/sites.json               —— 地图坐标/朝代/省份
 *  3. frontend/ 分类页                   —— 建筑分类
 *
 * 运行：npm run seed  （可重复执行，按名称幂等 upsert）
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const bcrypt = require('bcryptjs');

const config = require('../src/config');
const db = require('../src/config/database');
const userModel = require('../src/models/user.model');
const buildingModel = require('../src/models/building.model');
const knowledgeModel = require('../src/models/knowledge.model');
const settingModel = require('../src/models/setting.model');
const { builtinKnowledge } = require('../src/services/knowledge.service');
const logger = require('../src/utils/logger');

const frontendRoot = config.frontendRoot;

// ---------- 1. 读取建筑内容 ----------
function loadBuildingInfo() {
  const file = path.join(frontendRoot, 'data', 'buildings_info.json');
  if (!fs.existsSync(file)) {
    logger.warn('未找到 buildings_info.json，跳过建筑内容导入');
    return {};
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// ---------- 2. 读取地图坐标（sites.json 实为 JS 文件） ----------
function loadSites() {
  const file = path.join(frontendRoot, 'sites.json');
  if (!fs.existsSync(file)) {
    logger.warn('未找到 sites.json，跳过坐标导入');
    return [];
  }
  const content = fs.readFileSync(file, 'utf8');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(`${content}\n; globalThis.__sites = sitesData;`, sandbox);
  return sandbox.__sites || [];
}

// ---------- 3. 从分类页提取 建筑名 -> 分类 ----------
const CATEGORY_PAGES = {
  'gongdianfudi.html': '宫殿府邸',
  'chengyuanchenglou.html': '城垣城楼',
  'tanmiaocitang.html': '坛庙祠堂',
  'zonghexingjianzhu.html': '综合建筑',
  'zhaidiminju.html': '宅第民居',
  'qiaohanmatou.html': '桥涵码头',
  'siquantadong.html': '寺观塔幢',
  'chitangjingquan.html': '池塘井泉',
  'dianpuzuofang.html': '店铺作坊',
  'tingtailouque.html': '亭台楼阙',
  'yuanyouyuanlin.html': '园林景观',
  'dibaquyan.html': '石窟寺及石刻',
  'beifangyingbi.html': '影壁碑刻',
  'xuetangshuyuan.html': '学塾书院',
  'yashuguandi.html': '衙署官邸'
};

function normalizeName(name) {
  return String(name || '').replace(/（.*?）|\(.*?\)/g, '').trim();
}

function loadCategoryMap() {
  const map = new Map();
  for (const [page, category] of Object.entries(CATEGORY_PAGES)) {
    const file = path.join(frontendRoot, page);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    const names = [...html.matchAll(/data-name="([^"]+)"/g)].map((m) => m[1]);
    for (const name of names) {
      map.set(normalizeName(name), category);
    }
  }
  return map;
}

// ---------- 4. 关键词分类兜底 ----------
const CATEGORY_KEYWORDS = [
  [/书院|学堂|私塾|贡院|考棚/, '学塾书院'],
  [/寺|塔|庙|祠|坛|观|宫观|庵|堂/, '寺观塔幢'],
  [/桥|码头|渡|闸/, '桥涵码头'],
  [/楼|阁|亭|台|阙/, '亭台楼阙'],
  [/园|林|山庄|苑/, '园林景观'],
  [/府|宫|殿|王府|行宫/, '宫殿府邸'],
  [/城墙|城楼|门|关|瓮城/, '城垣城楼'],
  [/民居|宅|村|庄|寨|大院|土楼/, '宅第民居'],
  [/石窟|石刻|碑|造像/, '石窟寺及石刻'],
  [/泉|井|池/, '池塘井泉'],
  [/铺|坊|号|当铺|作坊/, '店铺作坊'],
  [/署|衙/, '衙署官邸']
];

function inferCategory(name, pageCategory) {
  if (pageCategory) return pageCategory;
  for (const [pattern, category] of CATEGORY_KEYWORDS) {
    if (pattern.test(name)) return category;
  }
  return null;
}

// ---------- 5. 解析图片/页面 ----------
function resolveImage(name) {
  const candidates = [
    path.join(frontendRoot, 'images', 'buildings', `${name}.jpg`),
    path.join(frontendRoot, 'images', 'buildings', `${name}.png`),
    path.join(frontendRoot, 'images', `${name}.jpg`),
    path.join(frontendRoot, 'images', `${name}.png`)
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return `images/${path.basename(path.dirname(candidate)) === 'buildings' ? 'buildings/' : ''}${path.basename(candidate)}`;
    }
  }
  return null;
}

function resolvePageUrl(name) {
  const candidate = path.join(frontendRoot, 'buildings', `${name}.html`);
  return fs.existsSync(candidate) ? `buildings/${encodeURIComponent(name)}.html` : null;
}

// ---------- 主流程 ----------
function extractStat(info, label) {
  const item = (info.historyStats || []).find((s) => String(s.label).includes(label));
  return item ? String(item.value).trim() : null;
}

function seedAdmin() {
  const existing = userModel.findByUsername(config.admin.username);
  if (existing) {
    logger.info('管理员已存在，跳过创建', { username: config.admin.username });
    return;
  }
  const passwordHash = bcrypt.hashSync(config.admin.password, 10);
  userModel.create({
    username: config.admin.username,
    email: 'admin@example.com',
    passwordHash,
    role: 'admin'
  });
  logger.info('默认管理员已创建', { username: config.admin.username });
}

function seedBuildings() {
  const infoMap = loadBuildingInfo();
  const sites = loadSites();
  const categoryMap = loadCategoryMap();

  // 坐标索引：名称 -> {lng, lat, dynasty, province}
  const coordIndex = new Map();
  for (const site of sites) {
    coordIndex.set(site.name, site);
  }

  const siteNames = new Set(sites.map((s) => s.name));
  const allNames = new Set([...Object.keys(infoMap), ...siteNames]);
  let inserted = 0;
  let updated = 0;

  for (const name of allNames) {
    const info = infoMap[name] || {};
    const coord = coordIndex.get(name) || {};

    const history = Array.isArray(info.historyParagraphs)
      ? info.historyParagraphs.join('\n')
      : null;
    const description = Array.isArray(info.featureParagraphs)
      ? info.featureParagraphs.join('\n')
      : null;
    const features = [
      ...(Array.isArray(info.historyFeatures) ? info.historyFeatures : []),
      ...(Array.isArray(info.featureFeatures) ? info.featureFeatures : [])
    ].join('\n') || null;

    const category = inferCategory(name, categoryMap.get(normalizeName(name)));
    const data = {
      name,
      category,
      dynasty: coord.dynasty || extractStat(info, '朝代'),
      province: coord.province || null,
      location: extractStat(info, '位置'),
      lng: coord.lng !== undefined ? Number(coord.lng) : null,
      lat: coord.lat !== undefined ? Number(coord.lat) : null,
      description,
      history,
      craft: null,
      features,
      protection_level: extractStat(info, '级别'),
      image_url: resolveImage(name),
      video_url: null,
      model_url: null,
      page_url: resolvePageUrl(name)
    };

    const existing = buildingModel.findByName(name);
    if (existing) {
      buildingModel.update(existing.id, data);
      updated += 1;
    } else {
      buildingModel.create(data);
      inserted += 1;
    }
  }

  logger.info('建筑数据入库完成', { total: allNames.size, inserted, updated });
}

function seedKnowledge() {
  let count = 0;
  for (const item of builtinKnowledge) {
    const question = item.keywords.join(' ');
    const exists = db.prepare('SELECT id FROM knowledge_base WHERE question = ?').get(question);
    if (exists) continue;
    knowledgeModel.create({ question, answer: item.answer, category: '内置知识' });
    count += 1;
  }
  logger.info('知识库种子完成', { inserted: count });
}

function seedSettings() {
  const mapState = {
    center: [35.0, 108.0],
    zoom: 4,
    rotation: 0,
    selectedBuildingId: null
  };
  settingModel.set('map.state', mapState);
  settingModel.set('site.title', '古筑风华 · 中国古建筑数字遗产');
  settingModel.set('charts.dashboard', {
    theme: 'light',
    layout: 'grid',
    categoriesVisible: true,
    provincesVisible: true
  });
  logger.info('默认设置已写入', { keys: ['map.state', 'site.title', 'charts.dashboard'] });
}

function main() {
  logger.info('===== 开始数据入库 =====');
  seedAdmin();
  seedBuildings();
  seedKnowledge();
  seedSettings();
  logger.info('===== 数据入库完成 =====');
}

main();
