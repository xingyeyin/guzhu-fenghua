const fs = require("fs");
const path = require("path");

const dituPath = path.join(__dirname, "ditu.html");
let html = fs.readFileSync(dituPath, "utf-8");

// 匹配 sitesData 数组的起始和结束位置
const startMarker = "const sitesData = [";
const endMarker = "];";

const startIndex = html.indexOf(startMarker);
const endIndex = html.indexOf(endMarker, startIndex);
if (startIndex === -1 || endIndex === -1) {
  console.error("❌ 未找到 sitesData 数组");
  process.exit(1);
}

// 提取数组内容的字符串
let arrayStr = html.slice(startIndex + startMarker.length, endIndex).trim();
// 去掉可能的结尾分号
if (arrayStr.endsWith(";")) arrayStr = arrayStr.slice(0, -1);

// 解析为真实的 JavaScript 对象数组（注意：原数据是合法的 JS 对象，但需要安全评估）
// 使用 eval 或 new Function，注意安全性（数据来自你自己，没问题）
let sitesData;
try {
  sitesData = eval("([" + arrayStr + "])");
} catch (e) {
  console.error("❌ 解析 sitesData 失败：", e);
  process.exit(1);
}

console.log(`📦 原数据共 ${sitesData.length} 条`);

// 为每条数据生成 url 字段（如果原本没有 url 或为空）
let modifiedCount = 0;
const updatedData = sitesData.map((site) => {
  // 如果已经有 url 且不为空，跳过
  if (site.url && site.url.trim() !== "") return site;
  // 生成文件名：建筑名称 + .html（注意中文文件名浏览器可正常访问，但建议用 encodeURIComponent？不需要，直接使用）
  const fileName = encodeURIComponent(site.name) + ".html"; // 保险做法：编码中文
  // 但你的生成脚本直接用了中文名，所以也可以直接用中文
  // 实际文件名为中文，所以这里用 site.name + '.html' 即可
  // 为了兼容，我们使用原始中文名（不编码）
  const rawFileName = site.name + ".html";
  const newUrl = `buildings/${rawFileName}`;
  return { ...site, url: newUrl };
});

// 将更新后的数组重新组装成字符串（保持格式美观）
function formatArray(arr) {
  return arr
    .map((item) => {
      // 将对象转为 JSON 字符串，然后美化缩进（2空格）
      let str = JSON.stringify(item, null, 2);
      // 替换掉 JSON 中过度换行，使其更贴近原风格（可选）
      // 这里直接返回即可
      return str;
    })
    .join(",\n");
}

const newArrayStr = formatArray(updatedData);
// 重新构建整个 script 块中的内容（保持原有缩进）
const beforeArray = html.slice(0, startIndex + startMarker.length);
const afterArray = html.slice(endIndex);
const newHtml = beforeArray + "\n" + newArrayStr + afterArray;

// 备份原文件
const backupPath = dituPath + ".backup";
fs.writeFileSync(backupPath, html, "utf-8");
console.log(`✅ 已备份原文件至 ${backupPath}`);

// 写入修改后的文件
fs.writeFileSync(dituPath, newHtml, "utf-8");
console.log(
  `🎉 成功更新 ${updatedData.filter((s) => s.url !== sitesData.find((o) => o.name === s.name)?.url).length} 条 url 字段`,
);
console.log(
  `💡 请刷新地图页面测试点击标记，应该能正常跳转到 buildings/ 下的详情页。`,
);
