/**
 * 商城配置助手：会员价格 / 象币充值比例 / 充值档位
 * 全部存 site_config 表，后台实时可改，无需重启
 */
const pool = require('./db');

// 商城相关配置键
const SHOP_CONFIG_KEYS = [
  { key: 'monthly_price', def: '28', desc: '月卡会员价格（象币/元）' },
  { key: 'yearly_price', def: '88', desc: '年卡会员价格（象币/元）' },
  { key: 'lifetime_price', def: '258', desc: '终身会员价格（象币/元）' },
  { key: 'coin_exchange_rate', def: '10', desc: '充值比例：1元 = N 象币' },
  // 充值档位 JSON：[{"amount":6,"coins":60,"tag":"体验包"}, ...]
  { key: 'coin_packages', def: '[{"amount":6,"coins":60,"tag":"体验包"},{"amount":30,"coins":320,"tag":"送20币"},{"amount":68,"coins":750,"tag":"送70币"},{"amount":128,"coins":1500,"tag":"送180币"}]', desc: '象币充值档位（JSON数组）' },
  { key: 'recharge_enabled', def: '1', desc: '是否开放象币充值 1是 0否' },
];

/** 确保键存在 */
async function ensureShopConfigKeys() {
  for (const item of SHOP_CONFIG_KEYS) {
    await pool.query(
      'INSERT OR IGNORE INTO site_config (config_key, config_value, description) VALUES (?, ?, ?)',
      [item.key, item.def, item.desc]
    );
  }
}

/** 读取商城配置（解析为结构化对象） */
async function getShopConfig() {
  await ensureShopConfigKeys();
  const keys = SHOP_CONFIG_KEYS.map(i => i.key);
  const [rows] = await pool.query(
    `SELECT config_key, config_value FROM site_config WHERE config_key IN (${keys.map(() => '?').join(',')})`,
    keys
  );
  const cfg = {};
  rows.forEach(r => { cfg[r.config_key] = r.config_value; });

  let packages = [];
  try { packages = JSON.parse(cfg.coin_packages || '[]'); } catch (e) { packages = []; }

  return {
    prices: {
      monthly: parseFloat(cfg.monthly_price) || 28,
      yearly: parseFloat(cfg.yearly_price) || 88,
      lifetime: parseFloat(cfg.lifetime_price) || 258,
    },
    coin_exchange_rate: parseFloat(cfg.coin_exchange_rate) || 10,
    coin_packages: Array.isArray(packages) ? packages : [],
    recharge_enabled: cfg.recharge_enabled === '1',
  };
}

/** 保存商城配置（白名单键 + 基础校验） */
async function saveShopConfig(data) {
  await ensureShopConfigKeys();
  const allowed = new Set(SHOP_CONFIG_KEYS.map(i => i.key));
  for (const [k, v] of Object.entries(data)) {
    if (!allowed.has(k)) continue;
    let val = String(v ?? '');
    // 数值键校验
    if (['monthly_price', 'yearly_price', 'lifetime_price', 'coin_exchange_rate'].includes(k)) {
      const n = parseFloat(val);
      if (isNaN(n) || n < 0) continue; // 非法值跳过
      val = String(n);
    }
    // JSON 键校验
    if (k === 'coin_packages') {
      try {
        const arr = typeof v === 'string' ? JSON.parse(v) : v;
        if (!Array.isArray(arr)) continue;
        // 只保留合法档位
        const clean = arr
          .filter(p => p && !isNaN(parseFloat(p.amount)) && !isNaN(parseFloat(p.coins)) && parseFloat(p.amount) > 0)
          .map(p => ({ amount: parseFloat(p.amount), coins: parseFloat(p.coins), tag: String(p.tag || '') }));
        val = JSON.stringify(clean);
      } catch (e) { continue; }
    }
    await pool.query('UPDATE site_config SET config_value=? WHERE config_key=?', [val, k]);
  }
}

module.exports = { getShopConfig, saveShopConfig, ensureShopConfigKeys };
