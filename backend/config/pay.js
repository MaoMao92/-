/**
 * 支付配置存取助手
 * 配置存于 site_config 表（后台可改），.env 仅作为兜底默认值
 * 优先级：数据库 site_config > 环境变量 .env
 */
const pool = require('./db');

// 支付相关配置键清单（含默认值与说明）
const PAY_CONFIG_KEYS = [
  { key: 'pay_enabled',      def: '0', desc: '启用真实易支付 1是 0否（0=走模拟支付）' },
  { key: 'pay_gateway',     default: 'easypay', def: 'easypay', desc: '支付网关类型 easypay（预留扩展）' },
  { key: 'easypay_mch_id',  def: '', desc: '易支付商户号 PID' },
  { key: 'easypay_key',     def: '', desc: '易支付通信密钥 KEY' },
  { key: 'easypay_url',     def: 'https://api.v937.com/submit.php', desc: '易支付网关地址' },
  { key: 'easypay_notify_url', def: '', desc: '异步回调地址（留空自动拼接 SITE_URL）' },
  { key: 'easypay_return_url', def: '', desc: '支付完成跳转地址（留空自动拼接 SITE_URL/vip）' },
];

// 内存缓存（避免每个订单都查库；保存后手动刷新）
let cache = null;

/** 确保支付配置键存在（INSERT OR IGNORE） */
async function ensurePayConfigKeys() {
  for (const item of PAY_CONFIG_KEYS) {
    await pool.query(
      'INSERT OR IGNORE INTO site_config (config_key, config_value, description) VALUES (?, ?, ?)',
      [item.key, item.def, item.desc]
    );
  }
}

/** 读取完整支付配置（DB 优先，.env 兜底） */
async function getPayConfig() {
  await ensurePayConfigKeys();
  const keys = PAY_CONFIG_KEYS.map(i => i.key);
  const placeholders = keys.map(() => '?').join(',');
  const [rows] = await pool.query(
    `SELECT config_key, config_value FROM site_config WHERE config_key IN (${placeholders})`,
    keys
  );
  const cfg = {};
  rows.forEach(r => { cfg[r.config_key] = r.config_value; });

  const siteUrl = process.env.SITE_URL || 'http://localhost:5173';
  return {
    pay_enabled: cfg.pay_enabled === '1',
    pay_gateway: cfg.pay_gateway || 'easypay',
    easypay_mch_id: cfg.easypay_mch_id || process.env.EASYPAY_MCH_ID || '',
    easypay_key: cfg.easypay_key || process.env.EASYPAY_KEY || '',
    easypay_url: cfg.easypay_url || process.env.EASYPAY_URL || 'https://api.v937.com/submit.php',
    easypay_notify_url: cfg.easypay_notify_url || `${siteUrl}/api/orders/callback`,
    easypay_return_url: cfg.easypay_return_url || `${siteUrl}/vip`,
    site_url: siteUrl,
  };
}

/** 保存支付配置（仅允许白名单键） */
async function savePayConfig(data) {
  await ensurePayConfigKeys();
  const allowed = new Set(PAY_CONFIG_KEYS.map(i => i.key));
  for (const [k, v] of Object.entries(data)) {
    if (!allowed.has(k)) continue;
    await pool.query(
      'UPDATE site_config SET config_value=? WHERE config_key=?',
      [String(v ?? ''), k]
    );
  }
  cache = null; // 清缓存
}

module.exports = { getPayConfig, savePayConfig, PAY_CONFIG_KEYS };
