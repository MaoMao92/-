/**
 * 游戏批量导入核心库
 * 从腾讯文档导出的 Excel 解析游戏列表并入库
 * 列结构：序号 | 游戏名称([NS]/[PC]前缀) | "百度网盘:" | 百度链接 | "夸克网盘:" | 夸克链接
 */
const xlsx = require('xlsx');
const pool = require('../config/db');

/** 清洗标题：去掉平台前缀 */
function cleanTitle(raw) {
  return String(raw || '')
    .replace(/^\s*[\[【](NS移植|NS|PC|PSP|PSV|3DS|GBA)[\]】]\s*/i, '')
    .trim();
}

/** 判定平台：NS / PC */
function detectPlatform(raw) {
  const t = String(raw || '').trim();
  if (/^[\[【](NS移植|NS)[\]】]/i.test(t)) return 'ns';
  return 'pc'; // [PC] 及无前缀的统一归 PC
}

/** 生成占位封面（带标题文字） */
function placeholderCover(title, platform) {
  const short = title.slice(0, 10);
  const bg = platform === 'ns' ? 'c0392b' : '1a1a2e';
  return `https://placehold.co/600x400/${bg}/ffffff?text=${encodeURIComponent(short)}`;
}

/** 确保平台分类存在，返回 { ns: id, pc: id } */
async function ensurePlatformCategories() {
  const [cats] = await pool.query('SELECT id, slug FROM categories');
  const map = {};
  cats.forEach(c => { map[c.slug] = c.id; });

  if (!map['ns']) {
    const [r] = await pool.query(
      "INSERT INTO categories (name, slug, icon, sort_order, is_show, created_at, updated_at) VALUES ('NS游戏', 'ns', '🎮', 90, 1, datetime('now','localtime'), datetime('now','localtime'))"
    );
    map['ns'] = r.insertId;
    console.log(`✅ 创建分类 NS游戏 (id=${r.insertId})`);
  }
  if (!map['pc']) {
    const [r] = await pool.query(
      "INSERT INTO categories (name, slug, icon, sort_order, is_show, created_at, updated_at) VALUES ('PC游戏', 'pc', '💻', 91, 1, datetime('now','localtime'), datetime('now','localtime'))"
    );
    map['pc'] = r.insertId;
    console.log(`✅ 分类 PC游戏 (id=${r.insertId})`);
  }
  return map;
}

/**
 * 从 Excel 文件导入游戏
 * @param {string} filePath Excel 文件路径
 * @returns {Promise<{total, imported, skipped, nsCount, pcCount, errors}>}
 */
async function importGamesFromExcel(filePath) {
  const wb = xlsx.readFile(filePath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(ws, { header: 1, defval: '' });

  const catMap = await ensurePlatformCategories();

  // 现有标题集合（去重）
  const [existing] = await pool.query('SELECT title FROM games');
  const existingTitles = new Set(existing.map(g => g.title));

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const seen = new Set(); // 文件内去重

  let imported = 0, skipped = 0, nsCount = 0, pcCount = 0, errors = 0;

  pool.beginBatch();
  try {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rawTitle = String(r[1] || '').trim();
      if (!rawTitle) continue;

      const title = cleanTitle(rawTitle);
      if (!title) { skipped++; continue; }

      // 去重：与库内 + 文件内
      if (existingTitles.has(title) || seen.has(title)) { skipped++; continue; }
      seen.add(title);

      const platform = detectPlatform(rawTitle);
      const catId = platform === 'ns' ? catMap.ns : catMap.pc;
      const rowNo = String(r[0] || i).replace(/\D/g, '') || i;
      const slug = `${platform}-${rowNo}`;

      // 网盘链接
      const urls = [];
      const baidu = String(r[3] || '').trim();
      const quark = String(r[5] || '').trim();
      if (baidu && baidu.startsWith('http')) urls.push({ name: '百度网盘', url: baidu });
      if (quark && quark.startsWith('http')) urls.push({ name: '夸克网盘', url: quark });
      if (urls.length === 0) { skipped++; continue; } // 无链接跳过

      const platformName = platform === 'ns' ? 'NS（Nintendo Switch）' : 'PC';
      const description = `《${title}》${platformName} 平台游戏资源，提供百度网盘 / 夸克网盘下载。本站资源均来自网络整理，仅供学习交流使用。`;

      try {
        await pool.query(
          `INSERT INTO games (title, slug, cover_image, description, category_ids, is_hot, is_free, is_online, is_limited, price, download_urls, download_count, view_count, status, language, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, 1, 0, 0, 0, ?, 0, 0, 1, '中文', ?, ?)`,
          [title, slug, placeholderCover(title, platform), description, JSON.stringify([catId]), JSON.stringify(urls), now, now]
        );
        imported++;
        if (platform === 'ns') nsCount++; else pcCount++;
      } catch (e) {
        errors++;
        if (errors <= 5) console.error(`  行${i} 导入失败: ${e.message}`);
      }
    }
  } finally {
    pool.endBatch();
  }

  return { total: rows.length, imported, skipped, nsCount, pcCount, errors };
}

module.exports = { importGamesFromExcel, cleanTitle, detectPlatform };
