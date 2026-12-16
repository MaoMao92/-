const express = require('express');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');
const { getPayConfig, savePayConfig } = require('../config/pay');
const { getShopConfig, saveShopConfig } = require('../config/shop');

const router = express.Router();

// 获取前台配置
router.get('/public', async (req, res) => {
  try {
    await ensureSiteInfoKeys(); // 保证新增配置键即时入库（幂等）
    const [rows] = await pool.query('SELECT config_key, config_value, description FROM site_config');
    const config = {};
    rows.forEach(r => { config[r.config_key] = r.config_value; });
    res.json({ code: 200, data: config });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取所有配置（后台）
router.get('/', auth, adminAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM site_config ORDER BY id ASC');
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 批量更新配置
router.put('/', auth, adminAuth, async (req, res) => {
  try {
    const { configs } = req.body;
    if (!Array.isArray(configs)) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    for (const cfg of configs) {
      await pool.query(
        'UPDATE site_config SET config_value=? WHERE config_key=?',
        [cfg.config_value, cfg.config_key]
      );
    }
    res.json({ code: 200, message: '保存成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 仪表盘统计
router.get('/dashboard/stats', auth, adminAuth, async (req, res) => {
  try {
    const [gameCount] = await pool.query('SELECT COUNT(*) as count FROM games');
    const [userCount] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role='user'");
    const [orderCount] = await pool.query("SELECT COUNT(*) as count FROM membership_orders WHERE status='paid'");
    const [downloadCount] = await pool.query('SELECT COUNT(*) as count FROM download_logs');
    const [revenue] = await pool.query("SELECT COALESCE(SUM(amount),0) as total FROM membership_orders WHERE status='paid'");
    const [hotGames] = await pool.query('SELECT COUNT(*) as count FROM games WHERE is_hot=1');
    const [todayDownloads] = await pool.query("SELECT COUNT(*) as count FROM download_logs WHERE DATE(created_at)=DATE('now')");
    const [todayUsers] = await pool.query("SELECT COUNT(*) as count FROM users WHERE DATE(created_at)=DATE('now')");

    res.json({
      code: 200,
      data: {
        gameCount: gameCount[0].count,
        userCount: userCount[0].count,
        orderCount: orderCount[0].count,
        downloadCount: downloadCount[0].count,
        revenue: revenue[0].total,
        hotGames: hotGames[0].count,
        todayDownloads: todayDownloads[0].count,
        todayUsers: todayUsers[0].count
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 支付配置（后台）======

// 获取当前支付配置（密钥脱敏）
router.get('/payment', auth, adminAuth, async (req, res) => {
  try {
    const cfg = await getPayConfig();
    // 脱敏密钥
    const masked = {
      ...cfg,
      easypay_key: cfg.easypay_key ? '***' + cfg.easypay_key.slice(-4) : '',
    };
    res.json({ code: 200, data: masked });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 保存支付配置
router.put('/payment', auth, adminAuth, async (req, res) => {
  try {
    const body = req.body || {};
    // 前端可能传回脱敏值，跳过更新 key 为脱敏的占位符
    const data = { ...body };
    if (data.easypay_key === '********' || data.easypay_key?.startsWith('***')) {
      delete data.easypay_key;
    }
    await savePayConfig(data);
    res.json({ code: 200, message: '支付配置已保存' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 数据库管理（后台）======

// DB 概况
router.get('/db/info', auth, adminAuth, async (req, res) => {
  try {
    const dbPath = path.resolve(__dirname, '..', 'data.db');
    const stat = fs.existsSync(dbPath) ? fs.statSync(dbPath) : null;

    const tables = ['games', 'users', 'categories', 'membership_orders',
      'user_memberships', 'download_logs', 'site_config', 'faqs', 'announcements'];
    const counts = {};
    for (const t of tables) {
      const [rows] = await pool.query(`SELECT COUNT(*) as c FROM ${t}`);
      counts[t] = rows[0].c;
    }

    res.json({
      code: 200,
      data: {
        dbPath,
        fileSize: stat ? stat.size : 0,
        lastModified: stat ? stat.mtime : null,
        tables: counts,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 下载数据库备份（data.db）
router.get('/db/backup', auth, adminAuth, (req, res) => {
  try {
    const dbPath = path.resolve(__dirname, '..', 'data.db');
    if (!fs.existsSync(dbPath)) {
      return res.status(404).json({ code: 404, message: '数据库文件不存在' });
    }
    const filename = `backup-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.db`;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', fs.statSync(dbPath).size);
    fs.createReadStream(dbPath).pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 商城配置：会员价格 / 充值比例 / 充值档位（后台）======

router.get('/shop', auth, adminAuth, async (req, res) => {
  try {
    res.json({ code: 200, data: await getShopConfig() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

router.put('/shop', auth, adminAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const flat = {};
    // 兼容两种提交格式：{ prices: {monthly: 28} } 或 { monthly_price: 28 }
    if (body.prices) {
      if (body.prices.monthly !== undefined) flat.monthly_price = body.prices.monthly;
      if (body.prices.yearly !== undefined) flat.yearly_price = body.prices.yearly;
      if (body.prices.lifetime !== undefined) flat.lifetime_price = body.prices.lifetime;
    }
    if (body.coin_exchange_rate !== undefined) flat.coin_exchange_rate = body.coin_exchange_rate;
    if (body.coin_packages !== undefined) flat.coin_packages = body.coin_packages;
    if (body.recharge_enabled !== undefined) flat.recharge_enabled = body.recharge_enabled ? '1' : '0';
    await saveShopConfig(flat);
    res.json({ code: 200, message: '商城配置已保存' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 站点信息（后台）：主页标题 / 页脚 / 联系方式等 ======

// 站点信息白名单键（含默认值与说明，按分组）
const SITE_INFO_KEYS = [
  // 基础信息
  { key: 'site_name', def: '小象单机游戏', desc: '站点名称' },
  { key: 'site_slogan', def: '搜一搜✦你想找的', desc: '站点口号' },
  { key: 'site_logo', def: '', desc: '站点 Logo URL' },
  { key: 'site_description', def: '上千资源✦每日更新，搜一搜✦你想找的✦登陆购买✦包后续更新', desc: '站点简介（页脚展示）' },
  // SEO
  { key: 'seo_title', def: '', desc: '浏览器标题（留空用站点名称）' },
  { key: 'seo_keywords', def: '', desc: 'SEO 关键词（逗号分隔）' },
  { key: 'seo_description', def: '', desc: 'SEO 描述（留空用站点简介）' },
  // 首页展示
  { key: 'hero_title', def: '上千资源 ✦ 每日更新', desc: '首页大标题' },
  { key: 'hero_subtitle', def: '搜一搜，你想找的 · 登录购买，包后续更新', desc: '首页副标题' },
  { key: 'announcement_bar', def: '', desc: '首页顶部公告条（留空不显示）' },
  // 页脚
  { key: 'footer_about', def: '本站资源皆亲自测试，绿色无毒！致力于为广大用户提供一个清爽健康的游戏资源平台。', desc: '页脚「关于我们」文案' },
  { key: 'copyright_text', def: '', desc: '版权信息（留空默认 ©年份+站点名）' },
  { key: 'icp', def: '', desc: 'ICP 备案号' },
  { key: 'icp_police', def: '', desc: '公安备案号' },
  // 联系方式
  { key: 'contact_qq', def: '', desc: '联系 QQ' },
  { key: 'contact_wechat', def: '', desc: '联系微信' },
  { key: 'contact_email', def: '', desc: '联系邮箱' },
  { key: 'contact_tg', def: '', desc: 'Telegram 群链接' },
  { key: 'kefu_url', def: '', desc: '在线客服链接' },
  // 其他
  { key: 'sponsor_enabled', def: '1', desc: '是否显示赞助横幅（1=显示，0=隐藏）' },
  { key: 'sponsor_badge', def: '限时优惠', desc: '赞助横幅徽章文字（留空不显示徽章）' },
  { key: 'sponsor_title', def: '🐘 赞助小象，让我们走的更远', desc: '赞助横幅主标题（首页+会员页共用）' },
  { key: 'sponsor_text', def: '您的支持是我们持续更新的动力', desc: '赞助横幅副文案' },
  { key: 'analytics_code', def: '', desc: '第三方统计代码（如百度统计/51LA，原样粘贴 script 标签）' },
  // 封面匹配渠道 API Key（用于后台「补全封面」多渠道匹配）
  { key: 'rawg_api_key', def: '', desc: 'RAWG.io API Key（免费注册 https://rawg.io/apidocs，覆盖 NS/PC/PS/Xbox，含封面+简介）' },
  { key: 'steamgriddb_api_key', def: '', desc: 'SteamGridDB API Key（免费注册 https://www.steamgriddb.com/profile/preferences/api，高质量封面兜底）' },
];

async function ensureSiteInfoKeys() {
  for (const item of SITE_INFO_KEYS) {
    await pool.query(
      'INSERT OR IGNORE INTO site_config (config_key, config_value, description) VALUES (?, ?, ?)',
      [item.key, item.def, item.desc]
    );
  }
}

// 读取站点信息（后台）
router.get('/site', auth, adminAuth, async (req, res) => {
  try {
    await ensureSiteInfoKeys();
    const keys = SITE_INFO_KEYS.map(i => i.key);
    const [rows] = await pool.query(
      `SELECT config_key, config_value FROM site_config WHERE config_key IN (${keys.map(() => '?').join(',')})`,
      keys
    );
    const data = {};
    rows.forEach(r => { data[r.config_key] = r.config_value; });
    res.json({ code: 200, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 保存站点信息（后台，upsert 白名单键）
router.put('/site', auth, adminAuth, async (req, res) => {
  try {
    await ensureSiteInfoKeys();
    const allowed = new Set(SITE_INFO_KEYS.map(i => i.key));
    for (const [k, v] of Object.entries(req.body || {})) {
      if (!allowed.has(k)) continue;
      await pool.query('UPDATE site_config SET config_value=? WHERE config_key=?', [String(v ?? ''), k]);
    }
    res.json({ code: 200, message: '站点信息已保存，前台即时生效' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
