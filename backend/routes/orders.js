const express = require('express');
const crypto = require('crypto');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');
const { getPayConfig } = require('../config/pay');
const { getShopConfig } = require('../config/shop');

const router = express.Router();

// ====== 表迁移：订单表支持象币充值 ======
(async () => {
  try {
    const [cols] = await pool.query("PRAGMA table_info(membership_orders)");
    const names = cols.map(c => c.name);
    if (!names.includes('order_type')) {
      await pool.query("ALTER TABLE membership_orders ADD COLUMN order_type TEXT DEFAULT 'membership'");
      console.log('✅ orders 表迁移：+ order_type');
    }
    if (!names.includes('coins_amount')) {
      await pool.query("ALTER TABLE membership_orders ADD COLUMN coins_amount REAL DEFAULT 0");
      console.log('✅ orders 表迁移：+ coins_amount');
    }
  } catch (e) {
    console.error('⚠️ orders 表迁移检查失败（不阻塞启动）:', e.message);
  }
})();

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const SITE_URL = process.env.SITE_URL || 'http://localhost:5173';

// ====== 辅助函数 ======

/** 生成订单号: 时间戳 + 6位随机数 */
function genOrderNo() {
  const ts = Date.now().toString();
  const rand = Math.floor(Math.random() * 900000 + 100000);
  return `${ts}${rand}`;
}

/** 计算会员到期时间（叠加逻辑），返回 SQLite 兼容字符串 */
function calcExpireTime( membershipType, existingExpire ) {
  const now = new Date();
  let baseTime;
  
  if (!existingExpire || new Date(existingExpire) < now) {
    // 已过期或无会员：从现在开始算
    baseTime = now;
  } else {
    // 未过期：在现有到期时间上叠加
    baseTime = new Date(existingExpire);
  }

  const future = new Date(baseTime);
  if (membershipType === 'monthly') {
    future.setMonth(future.getMonth() + 1);
  } else if (membershipType === 'yearly') {
    future.setFullYear(future.getFullYear() + 1);
  } else if (membershipType === 'lifetime') {
    // 终身会员：给一个极远的未来日期（约 99999 天 = 274 年）
    future.setFullYear(future.getFullYear() + 274);
  }
  // 返回 SQLite DATETIME 格式字符串
  return future.toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * 生成易支付风格的签名（仅开发用）
 * 真实易支付的签名算法是 paramStr + key 做 md5
 */
function genSign(params, secretKey) {
  // 把所有非空参数按 key 升序排列，拼接成 key1=val1&key2=val2...
  const sortedKeys = Object.keys(params).sort();
  const parts = sortedKeys
    .filter(k => params[k] !== '' && params[k] !== undefined && params[k] !== null)
    .map(k => `${k}=${params[k]}`);
  const paramStr = parts.join('&');
  return crypto.createHash('md5').update(paramStr + secretKey).digest('hex');
}

// ====== 公开接口 ======

/** 获取会员价格 */
router.get('/prices', async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT config_key, config_value FROM site_config WHERE config_key IN ('monthly_price','yearly_price','lifetime_price')"
    );
    const prices = {};
    rows.forEach(r => { prices[r.config_key] = Number(r.config_value); });
    res.json({ code: 200, data: prices });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 用户端接口 ======

/**
 * 创建支付订单（易支付风格）
 * POST /api/orders/create
 * body: { membership_type: 'monthly'|'yearly'|'lifetime', pay_type: 'wxpay'|'alipay' }
 * 返回: 订单号 + 模拟支付跳转 URL
 */
router.post('/create', auth, async (req, res) => {
  try {
    const { membership_type, pay_type = 'alipay' } = req.body;
    if (!['monthly', 'yearly', 'lifetime'].includes(membership_type)) {
      return res.status(400).json({ code: 400, message: '无效的会员类型' });
    }

    // 获取价格
    const [priceRows] = await pool.query(
      "SELECT config_value FROM site_config WHERE config_key=?",
      [`${membership_type}_price`]
    );
    if (!priceRows.length) {
      return res.status(400).json({ code: 400, message: '套餐不存在' });
    }
    const price = Number(priceRows[0].config_value);

    // 创建 pending 状态订单
    const orderNo = genOrderNo();
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await pool.query(
      `INSERT INTO membership_orders (order_no, user_id, membership_type, amount, status, created_at)
       VALUES (?, ?, ?, ?, 'pending', ?)`,
      [orderNo, req.user.id, membership_type, price, now]
    );

    // ====== 动态读取支付配置（数据库优先，.env 兜底）======
    const payCfg = await getPayConfig();
    let payUrl, mockCallbackUrl = null;

    if (payCfg.pay_enabled && payCfg.easypay_mch_id && payCfg.easypay_key) {
      // ====== 真实易支付：组装签名跳转 URL ======
      const params = {
        pid: payCfg.easypay_mch_id,
        type: pay_type,                                  // alipay | wxpay | qqpay
        out_trade_no: orderNo,
        notify_url: payCfg.easypay_notify_url,
        return_url: payCfg.easypay_return_url,
        name: `${membership_type}会员`,
        money: price.toFixed(2),
        sitename: '游戏资源站',
      };
      params.sign = genSign(params, payCfg.easypay_key);
      params.sign_type = 'MD5';
      payUrl = `${payCfg.easypay_url}?${new URLSearchParams(params).toString()}`;
      console.log(`💳 真实易支付订单: ${orderNo} 金额 ${price} 元`);
    } else {
      // ====== 模拟支付（开发用）======
      payUrl = `${SITE_URL}/api/orders/mock-pay?order_no=${orderNo}`;
      mockCallbackUrl = `${SITE_URL}/api/orders/mock-callback?order_no=${orderNo}&sign=dev`;
      console.log(`🧪 模拟支付订单: ${orderNo} 金额 ${price} 元`);
    }

    res.json({
      code: 200,
      message: '订单创建成功',
      data: {
        order_no: orderNo,
        amount: price,
        membership_type,
        pay_type,
        pay_url: payUrl,
        mock_callback_url: mockCallbackUrl,
        pay_enabled: payCfg.pay_enabled,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

/**
 * 模拟支付回调（开发阶段用，代替真实易支付）
 * GET /api/orders/mock-callback?order_no=xxx&sign=dev
 *
 * 真实易支付回调格式：
 * GET /api/orders/callback?pid=xxx&trade_no=xxx&out_trade_no=ORDER_NO&type=alipay&price=28&sign=xxx&sign_type=MD5
 */
router.get('/mock-callback', async (req, res) => {
  try {
    const { order_no } = req.query;
    if (!order_no) {
      return res.status(400).json({ code: 400, message: '缺少订单号' });
    }
    console.log(`📣 收到支付回调: order_no=${order_no}`);
    // 统一走发放逻辑（支持会员/充值两种订单）
    return fulfillOrder(order_no, res);
  } catch (err) {
    console.error('❌ 回调处理失败:', err.message);
    return res.json({ code: 500, message: 'fail' });
  }
});

/**
 * 真实易支付异步回调
 * GET/POST /api/orders/callback?pid=xxx&trade_no=xxx&out_trade_no=xxx&type=alipay&money=28.00&sign=xxx&sign_type=MD5
 */
async function handleRealCallback(req, res) {
  try {
    const params = req.method === 'GET' ? req.query : req.body;
    const { out_trade_no, sign, trade_status } = params;

    if (!out_trade_no || !sign) {
      return res.send('fail');
    }

    // 只处理支付成功状态（易支付 TRADE_SUCCESS）
    if (trade_status && trade_status !== 'TRADE_SUCCESS') {
      return res.send('success'); // 非成功状态也回 success 避免重试
    }

    // 验签：剔除 sign/sign_type 后按 key 升序拼接 + key 做 md5
    const payCfg = await getPayConfig();
    const toSign = {};
    for (const k in params) {
      if (k === 'sign' || k === 'sign_type') continue;
      toSign[k] = params[k];
    }
    const expected = genSign(toSign, payCfg.easypay_key);
    if (!payCfg.easypay_key || expected.toLowerCase() !== String(sign).toLowerCase()) {
      console.error('❌ 易支付验签失败:', out_trade_no);
      return res.send('fail');
    }

    // 内部转发到 mock-callback 的发放逻辑（sign=dev 跳过验签）
    req.query = { order_no: out_trade_no, sign: 'dev' };
    req.method = 'GET';
    // 直接调用 fulfillment：复用同一逻辑
    return fulfillOrder(out_trade_no, res);
  } catch (err) {
    console.error('❌ 真实回调处理失败:', err.message);
    return res.send('fail');
  }
}
router.get('/callback', handleRealCallback);
router.post('/callback', handleRealCallback);

/** 订单发放核心逻辑（mock-callback 与真实 callback 共用）
 *  按 order_type 分发：membership → 发会员；recharge → 加象币 */
async function fulfillOrder(orderNo, res) {
  const [orders] = await pool.query(
    "SELECT * FROM membership_orders WHERE order_no=?", [orderNo]
  );
  if (orders.length === 0) {
    return res.json({ code: 400, message: '订单不存在' });
  }
  const order = orders[0];
  if (order.status === 'paid') {
    return res.json({ code: 200, message: 'success (already paid)' });
  }

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const orderType = order.order_type || 'membership';

  // ====== 象币充值订单 ======
  if (orderType === 'recharge' || order.order_type === 'recharge') {
    const coins = Number(order.coins_amount) || 0;
    await pool.query(
      `UPDATE membership_orders SET status='paid', paid_at=? WHERE id=?`,
      [now, order.id]
    );
    await pool.query('UPDATE users SET coins = coins + ? WHERE id=?', [coins, order.user_id]);
    console.log(`🎉 充值订单 ${order.id}（${orderNo}）发放完成：+${coins} 象币`);
    return res.json({ code: 200, message: 'success' });
  }

  // ====== 会员订单 ======
  const [existing] = await pool.query('SELECT * FROM user_memberships WHERE user_id=?', [order.user_id]);
  const existingExpire = existing.length > 0 ? existing[0].expires_at : null;
  const newExpire = calcExpireTime(order.membership_type, existingExpire);

  await pool.query(
    `UPDATE membership_orders SET status='paid', paid_at=?, expires_at=? WHERE id=?`,
    [now, newExpire, order.id]
  );
  if (existing.length > 0) {
    await pool.query(
      'UPDATE user_memberships SET membership_type=?, starts_at=?, expires_at=? WHERE user_id=?',
      [order.membership_type, now, newExpire, order.user_id]
    );
  } else {
    await pool.query(
      'INSERT INTO user_memberships (user_id, membership_type, starts_at, expires_at) VALUES (?, ?, ?, ?)',
      [order.user_id, order.membership_type, now, newExpire]
    );
  }
  console.log(`🎉 订单 ${order.id}（${orderNo}）发放完成，到期: ${newExpire}`);
  return res.json({ code: 200, message: 'success' });
}

/** 支付页面跳转（浏览器用） */
router.get('/mock-pay', async (req, res) => {
  const { order_no } = req.query;
  // 显示模拟支付页面
  res.send(`
    <!DOCTYPE html>
    <html><head><meta charset="utf-8"><title>模拟支付</title></head>
    <body style="font-family:sans-serif;text-align:center;padding:40px;background:#0f0f1a;color:#e5e5e5">
      <h2>💳 模拟支付页面</h2>
      <p>订单号: ${order_no}</p>
      <p style="color:#888;font-size:12px">（开发阶段，真实环境会跳转到易支付）</p>
      <button onclick="document.location='/api/orders/mock-callback?order_no=${order_no}&sign=dev'"
        style="padding:12px 32px;background:#1a73e8;color:#fff;border:0;border-radius:8px;cursor:pointer;font-size:16px">
        ✅ 模拟支付成功
      </button>
    </body></html>
  `);
});

/**
 * 直接开通会员（开发测试用，走象币扣减）
 * POST /api/orders/purchase
 */
router.post('/purchase', auth, async (req, res) => {
  try {
    const { membership_type } = req.body;
    if (!['monthly', 'yearly', 'lifetime'].includes(membership_type)) {
      return res.status(400).json({ code: 400, message: '无效的会员类型' });
    }

    const [priceRows] = await pool.query(
      "SELECT config_value FROM site_config WHERE config_key=?",
      [`${membership_type}_price`]
    );
    const price = Number(priceRows[0].config_value);

    const [users] = await pool.query('SELECT coins FROM users WHERE id=?', [req.user.id]);
    if (users[0].coins < price) {
      return res.status(400).json({ code: 400, message: `象币不足，需要 ${price} 象币` });
    }

    // 扣象币
    await pool.query('UPDATE users SET coins=coins-? WHERE id=?', [price, req.user.id]);

    // 叠加会员时长
    const [existing] = await pool.query('SELECT * FROM user_memberships WHERE user_id=?', [req.user.id]);
    const existingExpire = existing.length > 0 ? existing[0].expires_at : null;
    const newExpire = calcExpireTime(membership_type, existingExpire);

    // 记录订单
    const orderNo = genOrderNo();
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await pool.query(
      `INSERT INTO membership_orders (user_id, membership_type, amount, status, paid_at, expires_at)
       VALUES (?, ?, ?, 'paid', ?, ?)`,
      [req.user.id, membership_type, price, now, newExpire]
    );

    // 更新会员
    if (existing.length > 0) {
      await pool.query(
        'UPDATE user_memberships SET membership_type=?, starts_at=?, expires_at=? WHERE user_id=?',
        [membership_type, now, newExpire, req.user.id]
      );
    } else {
      await pool.query(
        'INSERT INTO user_memberships (user_id, membership_type, starts_at, expires_at) VALUES (?, ?, ?, ?)',
        [req.user.id, membership_type, now, newExpire]
      );
    }

    res.json({
      code: 200,
      message: '购买成功！会员已开通',
      data: {
        membership_type,
        expires_at: newExpire,
        typeName: membership_type === 'monthly' ? '月卡会员' : membership_type === 'yearly' ? '年卡会员' : '终身会员'
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 象币充值 ======

/** 获取充值档位与比例（公开） */
router.get('/recharge-packages', async (req, res) => {
  try {
    const shop = await getShopConfig();
    res.json({
      code: 200,
      data: {
        enabled: shop.recharge_enabled,
        exchange_rate: shop.coin_exchange_rate,
        packages: shop.coin_packages,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

/**
 * 创建象币充值订单
 * POST /api/orders/recharge
 * body: { package_index: 0, pay_type: 'alipay' }
 */
router.post('/recharge', auth, async (req, res) => {
  try {
    const { package_index, pay_type = 'alipay' } = req.body;
    const shop = await getShopConfig();

    if (!shop.recharge_enabled) {
      return res.status(400).json({ code: 400, message: '象币充值暂未开放' });
    }
    const pkg = shop.coin_packages[Number(package_index)];
    if (!pkg) {
      return res.status(400).json({ code: 400, message: '无效的充值档位' });
    }

    const orderNo = genOrderNo();
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await pool.query(
      `INSERT INTO membership_orders (order_no, user_id, membership_type, amount, coins_amount, order_type, status, created_at)
       VALUES (?, ?, 'recharge', ?, ?, 'recharge', 'pending', ?)`,
      [orderNo, req.user.id, pkg.amount, pkg.coins, now]
    );

    // 支付 URL（与会员下单同一套逻辑）
    const payCfg = await getPayConfig();
    let payUrl, mockCallbackUrl = null;
    if (payCfg.pay_enabled && payCfg.easypay_mch_id && payCfg.easypay_key) {
      const params = {
        pid: payCfg.easypay_mch_id,
        type: pay_type,
        out_trade_no: orderNo,
        notify_url: payCfg.easypay_notify_url,
        return_url: payCfg.easypay_return_url,
        name: `象币充值 ${pkg.coins}币`,
        money: Number(pkg.amount).toFixed(2),
        sitename: '游戏资源站',
      };
      params.sign = genSign(params, payCfg.easypay_key);
      params.sign_type = 'MD5';
      payUrl = `${payCfg.easypay_url}?${new URLSearchParams(params).toString()}`;
    } else {
      payUrl = `${SITE_URL}/api/orders/mock-pay?order_no=${orderNo}`;
      mockCallbackUrl = `${SITE_URL}/api/orders/mock-callback?order_no=${orderNo}&sign=dev`;
    }

    console.log(`🪙 充值订单: ${orderNo} ¥${pkg.amount} → ${pkg.coins} 象币`);
    res.json({
      code: 200,
      message: '充值订单创建成功',
      data: {
        order_no: orderNo,
        amount: pkg.amount,
        coins: pkg.coins,
        pay_url: payUrl,
        mock_callback_url: mockCallbackUrl,
        pay_enabled: payCfg.pay_enabled,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

/** 我的订单 */
router.get('/my-orders', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM membership_orders WHERE user_id=? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// ====== 后台接口 ======

/** 后台订单列表 */
router.get('/admin/list', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;

    const [rows] = await pool.query(
      `SELECT o.*, u.username FROM membership_orders o 
       LEFT JOIN users u ON o.user_id=u.id 
       ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
      [Number(pageSize), offset]
    );
    const [countResult] = await pool.query('SELECT COUNT(*) as total FROM membership_orders');

    res.json({
      code: 200,
      data: { list: rows, total: countResult[0].total, page: Number(page), pageSize: Number(pageSize) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
