/**
 * Steam 封面/简介补全脚本
 * 通过 Steam 商店搜索接口匹配游戏标题，补全 cover_image（Steam CDN）与 description
 *
 * 用法：node scripts/fetch-covers.js [--limit N] [--force] [--delay ms]
 *   --limit N   本次最多处理 N 条（默认 200，可反复运行补全剩余）
 *   --force     重新匹配已有非占位封面的游戏
 *   --delay ms  每次请求间隔（默认 600ms，避免触发限流）
 *
 * 说明：可中断、可反复运行——已匹配的游戏（封面不再含 placehold.co）下次自动跳过。
 */
const https = require('https');
const pool = require('../config/db');

const args = process.argv.slice(2);
const getArg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const LIMIT = parseInt(getArg('--limit', '200'));
const FORCE = args.includes('--force');
const DELAY = parseInt(getArg('--delay', '600'));

const sleep = ms => new Promise(r => setTimeout(r, ms));

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch { reject(new Error('JSON 解析失败')); }
      });
    }).on('error', reject);
  });
}

/** 提取可搜索的标题：去中文修饰，优先英文片段，否则原中文名 */
function searchTerms(title) {
  const terms = [];
  // 英文片段（3 字符以上）
  const latins = String(title).match(/[a-zA-Z][a-zA-Z0-9'&:\-. ]{2,}/g) || [];
  latins.map(s => s.trim()).filter(s => s.length >= 3 && /[a-zA-Z]/.test(s))
    .sort((a, b) => b.length - a.length).slice(0, 2)
    .forEach(s => terms.push(s));
  // 中文名（去书名号/版本词）
  const cn = String(title).replace(/《|》|「|」/g, ' ')
    .replace(/(中文版|汉化版|重制版|重制版|豪华版|年度版|终极版|完全版|决定版|黄金版|整合版|免安装|绿色版|破解版|\+.*$)/g, '')
    .trim();
  if (cn && cn.length >= 2) terms.push(cn);
  return [...new Set(terms)];
}

(async () => {
  const where = FORCE ? '1=1' : "(cover_image LIKE '%placehold.co%')";
  const [games] = await pool.query(`SELECT id, title FROM games WHERE ${where} ORDER BY id LIMIT ?`, [LIMIT]);
  console.log(`🎮 本次处理 ${games.length} 条（limit=${LIMIT}, delay=${DELAY}ms）`);

  let matched = 0;
  for (let i = 0; i < games.length; i++) {
    const g = games[i];
    let appid = null;
    for (const term of searchTerms(g.title)) {
      try {
        const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=us&l=en`;
        const data = await fetchJson(url);
        if (data && data.items && data.items.length > 0) {
          appid = data.items[0].id;
          break;
        }
      } catch (e) { /* 单个失败继续 */ }
      await sleep(300);
    }

    if (appid) {
      const cover = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`;
      // 尝试抓简介
      let desc = null;
      try {
        const detail = await fetchJson(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=schinese&filters=short_description`);
        desc = detail?.[appid]?.data?.short_description || null;
      } catch { /* 忽略 */ }

      if (desc) {
        await pool.query('UPDATE games SET cover_image=?, description=? WHERE id=?', [cover, desc, g.id]);
      } else {
        await pool.query('UPDATE games SET cover_image=? WHERE id=?', [cover, g.id]);
      }
      matched++;
    }

    if ((i + 1) % 20 === 0) console.log(`  进度 ${i + 1}/${games.length}，已匹配 ${matched}`);
    await sleep(DELAY);
  }

  console.log(`\n🎉 完成：处理 ${games.length} 条，匹配成功 ${matched} 个（Steam 封面${matched ? ' + 简介' : ''}）`);
  console.log('💡 可重复运行本脚本继续补全剩余游戏');
  pool.close();
  process.exit(0);
})().catch(e => {
  console.error('❌ 失败:', e.message);
  process.exit(1);
});
