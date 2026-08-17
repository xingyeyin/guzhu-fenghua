/**
 * 知识库问答服务：内置知识 → 数据库知识 → DeepSeek 大模型
 */
const knowledgeModel = require('../models/knowledge.model');
const config = require('../config');
const logger = require('../utils/logger');

// 内置古建筑知识库（同时作为种子数据）
const builtinKnowledge = [
  { keywords: ['岳阳楼', '建造', '年代'], answer: '岳阳楼始建于东汉末年，历经多朝屡毁屡建，现存建筑为清代重建，以范仲淹《岳阳楼记》闻名天下。' },
  { keywords: ['岳阳楼', '范仲淹', '岳阳楼记'], answer: '岳阳楼因范仲淹《岳阳楼记》闻名，其中"先天下之忧而忧，后天下之乐而乐"成为千古名句。' },
  { keywords: ['故宫', '建造', '年代'], answer: '故宫始建于明永乐四年（1406年），历时14年建成，是明清两代24位皇帝的皇宫。' },
  { keywords: ['故宫', '面积', '多大'], answer: '故宫占地约72万平方米，建筑面积约15万平方米，是世界上现存规模最大、保存最完整的木质结构古建筑群。' },
  { keywords: ['长城', '建造', '朝代'], answer: '长城始建于春秋战国时期，秦统一后连接修缮，明代大规模修筑形成今天格局。' },
  { keywords: ['长城', '长度', '多长'], answer: '长城总长超过2万公里，其中明长城全长约8800公里，是世界上最长的城墙。' },
  { keywords: ['黄鹤楼', '建造', '年代'], answer: '黄鹤楼始建于三国时期，历代屡毁屡建，现存建筑为1985年重建。' },
  { keywords: ['黄鹤楼', '崔颢', '李白'], answer: '黄鹤楼因崔颢《黄鹤楼》诗闻名，李白登楼题诗留下"黄鹤楼中吹玉笛，江城五月落梅花"。' },
  { keywords: ['滕王阁', '建造', '年代'], answer: '滕王阁始建于唐代，因王勃《滕王阁序》闻名，与岳阳楼、黄鹤楼并称江南三大名楼。' },
  { keywords: ['天坛', '用途', '祭祀'], answer: '天坛是明清两代皇帝祭天祈谷的场所，是中国现存规模最大的坛庙建筑群。' },
  { keywords: ['颐和园', '建造', '年代'], answer: '颐和园始建于清乾隆年间，原名清漪园，光绪年间重建并改名颐和园。' },
  { keywords: ['苏州园林', '特点', '风格'], answer: '苏州园林以精巧设计著称，融合山水、建筑、诗词、书画，体现中国古代园林艺术的最高成就。' },
  { keywords: ['建筑', '结构', '斗拱'], answer: '斗拱是中国古代建筑特有构件，位于柱梁之间，由斗形木块和弓形横木组成，承重且装饰。' },
  { keywords: ['建筑', '屋顶', '样式'], answer: '中国古代建筑屋顶样式有硬山、悬山、歇山、庑殿、攒尖等，以庑殿顶级别最高。' },
  { keywords: ['保护', '文物', '单位'], answer: '古建筑按保护级别分为全国重点文物保护单位、省级、市县级文物保护单位等。' },
  { keywords: ['榫卯', '结构', '工艺'], answer: '榫卯是中国古建筑木构接合方式，通过凹凸配合连接，不用钉子却牢固无比。' }
];

async function queryKnowledge(query) {
  const q = String(query || '').toLowerCase();
  if (!q) return { answer: null, confidence: 0, source: 'none' };

  // 1. 内置知识库
  for (const item of builtinKnowledge) {
    if (item.keywords.some((kw) => q.includes(kw.toLowerCase()))) {
      return { answer: item.answer, confidence: 0.9, source: 'builtin' };
    }
  }

  // 2. 数据库知识库
  const rows = knowledgeModel.findAll(200);
  for (const row of rows) {
    const words = String(row.question).split(/[\s,，、]+/).filter((w) => w.length >= 2);
    const matched = words.filter((w) => q.includes(w.toLowerCase())).length;
    if (matched >= 2) {
      return { answer: row.answer, confidence: Math.min(0.95, 0.7 + matched * 0.05), source: 'database' };
    }
  }

  return { answer: null, confidence: 0, source: 'none' };
}

async function answerWithLLM(query) {
  if (!config.deepseekApiKey || config.deepseekApiKey.includes('your_')) {
    return '抱歉，AI 服务未配置密钥，暂时无法回答这个问题。';
  }
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.deepseekApiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是专业的中国古代建筑知识助手，请用简洁专业的语言回答。' },
          { role: 'user', content: query }
        ],
        temperature: 0.7,
        max_tokens: 500
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) return '抱歉，AI 服务暂时不可用，请稍后再试。';
    const data = await response.json();
    return data.choices?.[0]?.message?.content || '抱歉，AI 服务暂时不可用，请稍后再试。';
  } catch (error) {
    logger.warn('DeepSeek API 调用失败', { error: error.message });
    return '抱歉，AI 服务暂时不可用，请稍后再试。';
  }
}

async function chat(query) {
  const local = await queryKnowledge(query);
  if (local.confidence > 0.7 && local.answer) {
    return { answer: local.answer, source: local.source };
  }
  return { answer: await answerWithLLM(query), source: 'llm' };
}

module.exports = {
  builtinKnowledge,
  queryKnowledge,
  answerWithLLM,
  chat
};
