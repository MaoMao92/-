const express = require('express');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

/** 从请求中安全获取当前用户（可选登录） */
function getOptionalUser(req) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

/** SQLite 兼容的分类筛选条件（替代 JSON_CONTAINS） */
function categoryFilter(categoryId) {
  // category_ids 存 JSON 如 [1,2,3]，用 json_each 展开匹配
  return ` AND category_ids IS NOT NULL AND category_ids != '[]' AND EXISTS (
    SELECT 1 FROM json_each(games.category_ids) WHERE json_each.value = ${Number(categoryId)}
  )`;
}

// 游戏列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, pageSize = 20, category, keyword, sort, type } = req.query;
    const offset = (page - 1) * pageSize;

    let where = 'WHERE status=1';
    const params = [];

    if (type === 'hot') {
      where += ' AND is_hot=1';
    } else if (type === 'free') {
      where += ' AND is_free=1';
    } else if (type === 'online') {
      where += ' AND is_online=1';
    }

    if (category) {
      where += categoryFilter(category);
    }

    if (keyword) {
      where += ' AND title LIKE ?';
      params.push(`%${keyword}%`);
    }

    let orderBy = 'ORDER BY created_at DESC';
    if (sort === 'views') {
      orderBy = 'ORDER BY view_count DESC';
    } else if (sort === 'downloads') {
      orderBy = 'ORDER BY download_count DESC';
    }

    const [rows] = await pool.query(
      `SELECT id, title, slug, cover_image, version, size, language, category_ids, is_hot, is_free, is_online, is_limited, price, download_count, view_count, created_at FROM games ${where} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM games ${where}`, params
    );

    // 为每个游戏查询分类名
    const categories = await getAllCategoriesMap();
    const list = rows.map(g => ({
      ...g,
      category_names: getCategoryNames(g.category_ids, categories)
    }));

    res.json({
      code: 200,
      data: { list, total: countResult[0].total, page: Number(page), pageSize: Number(pageSize) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 游戏详情（★ 权限控制：按会员等级决定是否返回下载链接）
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let game;

    if (isNaN(id)) {
      const [rows] = await pool.query('SELECT * FROM games WHERE slug=? AND status=1', [id]);
      game = rows[0];
    } else {
      const [rows] = await pool.query('SELECT * FROM games WHERE id=? AND status=1', [id]);
      game = rows[0];
    }

    if (!game) {
      return res.status(404).json({ code: 404, message: '游戏不存在' });
    }

    // 增加浏览量
    await pool.query('UPDATE games SET view_count=view_count+1 WHERE id=?', [game.id]);

    const categories = await getAllCategoriesMap();
    game.category_names = getCategoryNames(game.category_ids, categories);
    game.images = game.images ? JSON.parse(game.images) : [];
    const allDownloadUrls = game.download_urls ? JSON.parse(game.download_urls) : [];
    game.download_urls = []; // 默认不返回

    // ★ 权限校验核心逻辑
    const user = getOptionalUser(req);
    let hasFullAccess = false;
    let memberType = null;

    if (game.is_free) {
      // 免费资源：所有人可见
      hasFullAccess = true;
    } else if (user) {
      // 已登录，查询会员状态
      const [memberships] = await pool.query('SELECT * FROM user_memberships WHERE user_id=?', [user.id]);
      if (memberships.length > 0) {
        const m = memberships[0];
        memberType = m.membership_type;
        const isActive = m.membership_type === 'lifetime' || (m.expires_at && new Date(m.expires_at) > new Date());
        if (isActive) {
          if (game.is_limited && m.membership_type !== 'lifetime') {
            // 限定资源 + 非终身会员：需要额外付费购买，详情页不直接给链接
            hasFullAccess = false;
          } else {
            hasFullAccess = true;
          }
        }
      }
    }

    if (hasFullAccess) {
      game.download_urls = allDownloadUrls;
      game.download_permission = 'granted';
    } else {
      // 不返回下载链接，但告知前端权限状态
      game.download_permission = user
        ? (memberType ? 'need_pay_for_limited' : 'need_member')
        : 'need_login';
      game.download_hint = memberType
        ? '该资源为限定资源，非终身会员需额外付费购买'
        : (game.is_free ? '免费资源可下载' : '请先登录并开通会员后查看下载链接');
    }

    // 敏感字段隐藏
    delete game.price; // 价格只在需要时显示
    if (!game.is_limited) delete game.price;

    res.json({ code: 200, data: game });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 热门推荐
router.get('/section/hot', async (req, res) => {
  try {
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 8));
    const [rows] = await pool.query(
      'SELECT id, title, slug, cover_image, price, is_limited FROM games WHERE status=1 AND is_hot=1 ORDER BY created_at DESC LIMIT ?', [limit]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 免费专区
router.get('/section/free', async (req, res) => {
  try {
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 8));
    const [rows] = await pool.query(
      'SELECT id, title, slug, cover_image, price, is_limited FROM games WHERE status=1 AND is_free=1 ORDER BY created_at DESC LIMIT ?', [limit]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 联机专区
router.get('/section/online', async (req, res) => {
  try {
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 8));
    const [rows] = await pool.query(
      'SELECT id, title, slug, cover_image, price, is_limited FROM games WHERE status=1 AND is_online=1 ORDER BY created_at DESC LIMIT ?', [limit]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 最新资源
router.get('/section/latest', async (req, res) => {
  try {
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 12));
    const [rows] = await pool.query(
      'SELECT id, title, slug, cover_image, category_ids, is_hot, price, is_limited, created_at FROM games WHERE status=1 ORDER BY created_at DESC LIMIT ?', [limit]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 后台游戏列表
router.get('/admin/list', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, pageSize = 20, keyword, category, status } = req.query;
    const offset = (page - 1) * pageSize;

    let where = 'WHERE 1=1';
    const params = [];

    if (keyword) {
      where += ' AND title LIKE ?';
      params.push(`%${keyword}%`);
    }
    if (status !== undefined && status !== '') {
      where += ' AND status=?';
      params.push(Number(status));
    }
    if (category) {
      where += categoryFilter(category);
    }

    const [rows] = await pool.query(
      `SELECT * FROM games ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), offset]
    );
    const [countResult] = await pool.query(`SELECT COUNT(*) as total FROM games ${where}`, params);

    const categories = await getAllCategoriesMap();
    const list = rows.map(g => ({
      ...g,
      category_names: getCategoryNames(g.category_ids, categories),
      images: g.images ? JSON.parse(g.images) : [],
      download_urls: g.download_urls ? JSON.parse(g.download_urls) : []
    }));

    res.json({
      code: 200,
      data: { list, total: countResult[0].total, page: Number(page), pageSize: Number(pageSize) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 后台获取单个游戏
router.get('/admin/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM games WHERE id=?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '游戏不存在' });
    }
    const game = rows[0];
    game.images = game.images ? JSON.parse(game.images) : [];
    game.download_urls = game.download_urls ? JSON.parse(game.download_urls) : [];
    game.category_ids = game.category_ids ? JSON.parse(game.category_ids) : [];
    res.json({ code: 200, data: game });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 创建游戏
router.post('/', auth, adminAuth, async (req, res) => {
  try {
    const {
      title, slug, cover_image, images, description, content, version, size, language,
      category_ids, is_hot, is_free, is_online, is_limited, price, download_urls, status
    } = req.body;

    if (!title) {
      return res.status(400).json({ code: 400, message: '游戏标题不能为空' });
    }
    if (!slug) {
      return res.status(400).json({ code: 400, message: '别名不能为空' });
    }

    await pool.query(
      `INSERT INTO games (title, slug, cover_image, images, description, content, version, size, language, category_ids, is_hot, is_free, is_online, is_limited, price, download_urls, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, slug, cover_image || null,
        JSON.stringify(images || []),
        description || null, content || null,
        version || null, size || null, language || '简体中文',
        JSON.stringify(category_ids || []),
        is_hot ? 1 : 0, is_free ? 1 : 0, is_online ? 1 : 0, is_limited ? 1 : 0,
        price || 0,
        JSON.stringify(download_urls || []),
        status ?? 1
      ]
    );
    res.json({ code: 200, message: '创建成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 更新游戏
router.put('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, slug, cover_image, images, description, content, version, size, language,
      category_ids, is_hot, is_free, is_online, is_limited, price, download_urls, status
    } = req.body;

    await pool.query(
      `UPDATE games SET title=?, slug=?, cover_image=?, images=?, description=?, content=?, version=?, size=?, language=?, category_ids=?, is_hot=?, is_free=?, is_online=?, is_limited=?, price=?, download_urls=?, status=? WHERE id=?`,
      [
        title, slug, cover_image || null,
        JSON.stringify(images || []),
        description || null, content || null,
        version || null, size || null, language || '简体中文',
        JSON.stringify(category_ids || []),
        is_hot ? 1 : 0, is_free ? 1 : 0, is_online ? 1 : 0, is_limited ? 1 : 0,
        price || 0,
        JSON.stringify(download_urls || []),
        status ?? 1, id
      ]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 删除游戏
router.delete('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM games WHERE id=?', [id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 下载游戏
router.post('/:id/download', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM games WHERE id=?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '游戏不存在' });
    }
    const game = rows[0];

    // 检查会员权限
    const [memberships] = await pool.query('SELECT * FROM user_memberships WHERE user_id=?', [req.user.id]);
    const [user] = await pool.query('SELECT coins FROM users WHERE id=?', [req.user.id]);

    let canDownload = false;
    let needPay = false;
    let cost = 0;

    if (game.is_free) {
      canDownload = true;
    } else if (memberships.length > 0) {
      const m = memberships[0];
      const isActive = m.membership_type === 'lifetime' || (m.expires_at && new Date(m.expires_at) > new Date());
      if (isActive) {
        if (game.is_limited && m.membership_type !== 'lifetime') {
          // 限定资源，非终身会员需要付费（折扣）
          needPay = true;
          cost = Math.ceil(game.price * 0.5);
        } else {
          canDownload = true;
        }
      }
    }

    if (!canDownload && !needPay) {
      needPay = true;
      cost = game.price;
    }

    if (needPay && cost > 0) {
      if (user[0].coins < cost) {
        return res.status(400).json({ code: 400, message: `象币不足，需要${cost}象币` });
      }
      // 扣除象币
      await pool.query('UPDATE users SET coins=coins-? WHERE id=?', [cost, req.user.id]);
    }

    // 记录下载
    const urls = game.download_urls ? JSON.parse(game.download_urls) : [];
    await pool.query('UPDATE games SET download_count=download_count+1 WHERE id=?', [id]);
    await pool.query('INSERT INTO download_logs (user_id, game_id, download_url) VALUES (?, ?, ?)', [req.user.id, id, JSON.stringify(urls)]);

    res.json({ code: 200, message: '下载成功', data: { download_urls: urls } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 辅助函数
async function getAllCategoriesMap() {
  const [rows] = await pool.query('SELECT id, name FROM categories');
  const map = {};
  rows.forEach(r => { map[r.id] = r.name; });
  return map;
}

function getCategoryNames(categoryIds, map) {
  if (!categoryIds) return [];
  try {
    const ids = typeof categoryIds === 'string' ? JSON.parse(categoryIds) : categoryIds;
    return ids.map(id => map[id]).filter(Boolean);
  } catch {
    return [];
  }
}

// ====== 后台：批量删除游戏 ======
router.post('/admin/batch-delete', auth, adminAuth, async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(n => Number.isInteger(n) && n > 0) : [];
    if (ids.length === 0) {
      return res.status(400).json({ code: 400, message: '请提供要删除的游戏 ID 列表' });
    }
    if (ids.length > 500) {
      return res.status(400).json({ code: 400, message: '单次最多删除 500 条' });
    }
    const placeholders = ids.map(() => '?').join(',');
    const [r] = await pool.query(`DELETE FROM games WHERE id IN (${placeholders})`, ids);
    res.json({ code: 200, message: `已删除 ${r.affectedRows} 个游戏`, data: { deleted: r.affectedRows } });
  } catch (err) {
    console.error('批量删除失败:', err);
    res.status(500).json({ code: 500, message: '批量删除失败' });
  }
});

// ====== 后台：批量导入游戏（Excel） ======
// 用于从腾讯文档等渠道导出的 Excel 批量入库，自动去重（按标题）
const multer = require('multer');
const os = require('os');
const pathLib = require('path');
const fsLib = require('fs');
const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    if (/\.(xlsx|xls)$/i.test(file.originalname)) cb(null, true);
    else cb(new Error('仅支持 .xlsx / .xls 文件'));
  }
});

router.post('/admin/import', auth, adminAuth, importUpload.single('file'), async (req, res) => {
  let tmpPath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ code: 400, message: '请上传 Excel 文件' });
    }
    // 写临时文件后交给导入库
    tmpPath = pathLib.join(os.tmpdir(), `games-import-${Date.now()}.xlsx`);
    fsLib.writeFileSync(tmpPath, req.file.buffer);

    const { importGamesFromExcel } = require('../scripts/import-lib');
    const result = await importGamesFromExcel(tmpPath);

    res.json({
      code: 200,
      message: `导入完成：新增 ${result.imported} 个（NS ${result.nsCount} / PC ${result.pcCount}），跳过 ${result.skipped}，失败 ${result.errors}`,
      data: result
    });
  } catch (err) {
    console.error('批量导入失败:', err);
    res.status(500).json({ code: 500, message: '导入失败: ' + err.message });
  } finally {
    if (tmpPath && fsLib.existsSync(tmpPath)) fsLib.unlinkSync(tmpPath);
  }
});

// ====== 后台：游戏封面/简介补全（多渠道级联：Steam → RAWG → SteamGridDB） ======
const https = require('https');
let coverTask = { running: false, processed: 0, matched: 0, total: 0, bySteam: 0, byRawg: 0, bySgdb: 0, startedAt: null };

function fetchJson(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0', ...headers } }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch { reject(new Error('bad json')); } });
    }).on('error', reject);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 封面本地化：下载外链图到 uploads/covers/，避免外部 CDN 被 ORB 拦截
const fs = require('fs');
const path = require('path');
const COVERS_DIR = path.join(__dirname, '..', 'uploads', 'covers');
if (!fs.existsSync(COVERS_DIR)) fs.mkdirSync(COVERS_DIR, { recursive: true });

function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://store.steampowered.com/' } }, res => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const ws = fs.createWriteStream(filepath);
      res.pipe(ws);
      ws.on('finish', () => ws.close(resolve));
      ws.on('error', reject);
    }).on('error', reject);
  });
}

function searchTermsFor(title) {
  const terms = [];
  const latins = String(title).match(/[a-zA-Z][a-zA-Z0-9'&:\-. ]{2,}/g) || [];
  latins.map(s => s.trim()).filter(s => s.length >= 3)
    .sort((a, b) => b.length - a.length).slice(0, 2)
    .forEach(s => terms.push(s));
  const cn = String(title).replace(/《|》|「|」/g, ' ')
    .replace(/(中文版|汉化版|重制版|豪华版|年度版|终极版|完全版|决定版|黄金版|整合版|免安装|绿色版|破解版|\+.*$)/g, '')
    .trim();
  if (cn && cn.length >= 2) terms.push(cn);
  return [...new Set(terms)];
}

// --- 渠道 1：Steam（免费无需 key，PC 游戏为主）---
async function matchSteam(terms) {
  for (const term of terms) {
    try {
      const data = await fetchJson(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=us&l=en`);
      if (data?.items?.length > 0) {
        const appid = data.items[0].id;
        let desc = null;
        try {
          const detail = await fetchJson(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=schinese&filters=short_description`);
          desc = detail?.[appid]?.data?.short_description || null;
        } catch { /* 忽略 */ }
        return { cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`, desc };
      }
    } catch { /* 忽略 */ }
    await sleep(300);
  }
  return null;
}

// --- 渠道 2：RAWG.io（需 key，覆盖 NS/PS/Xbox/PC，含简介）---
async function matchRawg(terms, apiKey) {
  if (!apiKey) return null;
  for (const term of terms) {
    try {
      const data = await fetchJson(`https://api.rawg.io/api/games?key=${apiKey}&search=${encodeURIComponent(term)}&page_size=1&search_precise=true`);
      const g = data?.results?.[0];
      if (g?.background_image) {
        let desc = null;
        try {
          const detail = await fetchJson(`https://api.rawg.io/api/games/${g.id}?key=${apiKey}`);
          desc = detail?.description_raw ? String(detail.description_raw).slice(0, 300) : null;
        } catch { /* 忽略 */ }
        return { cover: g.background_image, desc };
      }
    } catch { /* 忽略 */ }
    await sleep(300);
  }
  return null;
}

// --- 渠道 3：SteamGridDB（需 key，高质量封面兜底，仅图）---
async function matchSgdb(terms, apiKey) {
  if (!apiKey) return null;
  const headers = { Authorization: `Bearer ${apiKey}` };
  for (const term of terms) {
    try {
      const data = await fetchJson(`https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent(term)}`, headers);
      const game = data?.data?.[0];
      if (game?.id) {
        const grids = await fetchJson(`https://www.steamgriddb.com/api/v2/grids/game/${game.id}?limit=1`, headers);
        const img = grids?.data?.[0]?.url;
        if (img) return { cover: img, desc: null };
      }
    } catch { /* 忽略 */ }
    await sleep(300);
  }
  return null;
}

async function runCoverTask(limit, delay) {
  // 读取渠道 API key
  let rawgKey = '', sgdbKey = '';
  try {
    const [rows] = await pool.query("SELECT config_key, config_value FROM site_config WHERE config_key IN ('rawg_api_key','steamgriddb_api_key')");
    rows.forEach(r => {
      if (r.config_key === 'rawg_api_key') rawgKey = r.config_value || '';
      if (r.config_key === 'steamgriddb_api_key') sgdbKey = r.config_value || '';
    });
  } catch { /* 忽略 */ }
  console.log(`🖼️ 封面任务启动: Steam ✓ / RAWG ${rawgKey ? '✓' : '✗(未配key)'} / SGDB ${sgdbKey ? '✓' : '✗(未配key)'}`);

  coverTask = { running: true, processed: 0, matched: 0, total: 0, bySteam: 0, byRawg: 0, bySgdb: 0, startedAt: Date.now() };
  try {
    // 两类待处理：① 占位图（placehold.co）需先匹配渠道 ② 外链图（http 开头）需下载本地化
    const [games] = await pool.query(
      "SELECT id, title, cover_image FROM games WHERE cover_image LIKE 'http%' OR cover_image IS NULL OR cover_image = '' ORDER BY id LIMIT ?", [limit]
    );
    coverTask.total = games.length;
    for (const g of games) {
      try {
        let coverUrl = g.cover_image || '';
        let desc = null;
        let source = '';

        // 第一步：占位图先走渠道匹配
        if (!coverUrl || coverUrl.includes('placehold.co')) {
          const terms = searchTermsFor(g.title);
          let hit = await matchSteam(terms);
          source = hit ? 'steam' : '';
          if (!hit) { hit = await matchRawg(terms, rawgKey); source = hit ? 'rawg' : ''; }
          if (!hit) { hit = await matchSgdb(terms, sgdbKey); source = hit ? 'sgdb' : ''; }
          if (hit?.cover) { coverUrl = hit.cover; desc = hit.desc; }
        }

        // 第二步：外链图统一下载本地化（含上一步刚匹配到的）
        if (coverUrl && !coverUrl.includes('placehold.co')) {
          const filename = `g${g.id}.jpg`;
          await downloadImage(coverUrl, path.join(COVERS_DIR, filename));
          const localUrl = `/uploads/covers/${filename}`;
          if (desc) {
            await pool.query('UPDATE games SET cover_image=?, description=? WHERE id=?', [localUrl, desc, g.id]);
          } else {
            await pool.query('UPDATE games SET cover_image=? WHERE id=?', [localUrl, g.id]);
          }
          coverTask.matched++;
          if (source === 'steam') coverTask.bySteam++;
          else if (source === 'rawg') coverTask.byRawg++;
          else if (source === 'sgdb') coverTask.bySgdb++;
        }
      } catch (e) {
        // 单个失败跳过（下载失败保留原 URL，前端有 SVG 兜底）
        console.warn(`封面处理失败 #${g.id} ${g.title}: ${e.message}`);
      }
      coverTask.processed++;
      await sleep(delay);
    }
  } catch (e) {
    console.error('封面任务异常:', e.message);
  } finally {
    coverTask.running = false;
    console.log(`🖼️ 封面补全结束: ${coverTask.processed}/${coverTask.total}，本地化 ${coverTask.matched}（Steam ${coverTask.bySteam} / RAWG ${coverTask.byRawg} / SGDB ${coverTask.bySgdb}）`);
  }
}

// 启动封面补全任务
router.post('/admin/fetch-covers', auth, adminAuth, async (req, res) => {
  if (coverTask.running) {
    return res.json({ code: 400, message: '任务正在运行中', data: coverTask });
  }
  const limit = Math.min(parseInt(req.body?.limit) || 200, 2000);
  const delay = Math.max(parseInt(req.body?.delay) || 600, 200);
  runCoverTask(limit, delay); // 异步执行，不阻塞响应
  res.json({ code: 200, message: `封面补全任务已启动（本批 ${limit} 条）`, data: coverTask });
});

// 查询任务进度
router.get('/admin/fetch-covers/status', auth, adminAuth, (req, res) => {
  res.json({ code: 200, data: coverTask });
});

module.exports = router;
