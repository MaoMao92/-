# 🎮 游戏资源站 — 对接说明 & 二次开发指南

> 这份文档告诉你：怎么把 mock 支付换成真实易支付 / 怎么改前端风格 / 怎么加新功能模块

---

## 一、接入真实易支付（生产必备）

当前 `POST /api/orders/create` 创建订单后 `payment_url` 返回 null，`GET /api/orders/mock-callback` 是本地开发用的模拟回调。接入真实易支付只需两步。

### 1.1 填写易支付配置

去易支付平台申请商户号（如 v937.com、payjs 等），拿到商户号 + 通信密钥。

编辑 `backend/.env`（开发）或 `.env`（生产）：

```env
# ======== 易支付配置 ========
EASYPAY_MCH_ID=12345                    # 你的商户号
EASYPAY_KEY=xxxxxxxxxxxxxxxx            # 通信密钥
EASYPAY_URL=https://api.v937.com/submit.php   # 支付网关地址
EASYPAY_NOTIFY_URL=https://yourgame.com/api/orders/notify  # 异步回调地址
EASYPAY_RETURN_URL=https://yourgame.com/vip    # 同步跳转地址
```

**安全提示**：
- 回调地址必须是公网可访问的 HTTPS URL
- 回调地址不能带认证（支付平台没法签名 JWT）
- 易支付只认你配置的 IP 白名单，先在易支付后台把服务器公网 IP 加进去

### 1.2 改造 orders.js

打开 `backend/routes/orders.js`，找到 `POST /orders/create` 路由，把 mock 创建改为真实签名：

```javascript
const crypto = require('crypto');

// 真实易支付签名逻辑
function signEasyPay(params, key) {
  // 1. 按 key 升序排列
  const keys = Object.keys(params).sort();
  // 2. 拼接 key=value
  const str = keys.map(k => `${k}=${params[k]}`).join('&') + key;
  // 3. md5 签名
  return crypto.createHash('md5').update(str).digest('hex');
}

// POST /orders/create — 改造后
router.post('/create', auth, async (req, res) => {
  const { membership_type } = req.body;
  // ...（参数校验 + 创建 pending 订单 + 保存 order_no，这部分不变）...
  
  // ↓↓↓ 原来这里直接返回 null，现在改成真实支付参数
  const priceMap = { monthly: 28, yearly: 88, lifetime: 258 };
  const params = {
    pid: process.env.EASYPAY_MCH_ID,
    type: 'alipay',                      // 或 wxpay
    notify_url: process.env.EASYPAY_NOTIFY_URL,
    return_url: process.env.EASYPAY_RETURN_URL,
    out_trade_no: order_no,
    total_fee: priceMap[membership_type],
    subject: `${siteName} - ${typeName}购买`,
  };
  params.sign = signEasyPay(params, process.env.EASYPAY_KEY);
  params.sign_type = 'MD5';
  
  // 返回支付网关 URL + 参数
  const paymentUrl = `${process.env.EASYPAY_URL}?${new URLSearchParams(params).toString()}`;
  
  res.json({
    code: 200,
    data: {
      order_no,
      amount: params.total_fee,
      status: 'pending',
      payment_url: paymentUrl,          // ← 前端用这个跳转
    }
  });
});
```

### 1.3 实现真实回调验签

替换 `mock-callback` 为 `/notify`：

```javascript
// POST /orders/notify — 真实易支付异步回调
router.post('/notify', express.urlencoded({ extended: true }), async (req, res) => {
  const body = req.body;
  
  // 1. 验签：移除 sign/sign_type，对剩余参数按 key 排序拼接 md5
  const { sign, sign_type, ...rest } = body;
  const expectedSign = signEasyPay(rest, process.env.EASYPAY_KEY);
  
  if (sign.toLowerCase() !== expectedSign.toLowerCase()) {
    console.error('❌ 易支付签名不匹配:', { received: sign, expected: expectedSign });
    return res.send('fail');  // 易支付收到 fail 会重试
  }
  
  // 2. 用 out_trade_no（即我们的 order_no）精确查单
  const orderNo = body.out_trade_no;
  const [orders] = await db.query('SELECT * FROM membership_orders WHERE order_no = ?', [orderNo]);
  if (orders.length === 0) return res.send('fail');
  const order = orders[0];
  
  // 3. 防重复回调
  if (order.status === 'paid') return res.send('success');
  
  // 4. 校验金额（可选但推荐）
  if (parseFloat(body.total_fee) !== parseFloat(order.amount)) {
    console.error('❌ 金额不匹配:', body.total_fee, 'vs', order.amount);
    return res.send('fail');
  }
  
  // 5. 更新订单 + 发放会员（这部分和 mock-callback 里的逻辑一模一样）
  //    ...（叠加会员时长逻辑抄原来的 mock-callback）...
  
  res.send('success');  // ← 易支付收到 success 就不再重试
});
```

### 1.4 前端改造点

`frontend/src/pages/Vip.jsx` 里购买按钮点击后：

```javascript
// 创建订单
const res = await fetch('/api/orders/create', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ membership_type })
});
const data = await res.json();

// 新增：如果返回 payment_url，跳转支付
if (data.payment_url) {
  window.location.href = data.payment_url;
} else {
  // 否则走象币直接购买（开发模式）
  await fetch('/api/orders/purchase', { ... });
}
```

### 1.5 易支付验签完整逻辑（通用）

```javascript
function verifyEasyPaySign(params, key) {
  // params 就是 req.body 全部字段（包含 sign）
  
  // 1. 取签名值
  const receivedSign = params.sign;
  if (!receivedSign) return false;
  
  // 2. 剔除参与签名之外的字段（sign/sign_type）
  const toSign = {};
  for (const k in params) {
    if (k === 'sign' || k === 'sign_type') continue;
    toSign[k] = params[k];
  }
  
  // 3. 按 key 升序排列
  const sortedKeys = Object.keys(toSign).sort();
  
  // 4. 拼接：key1=value1&key2=value2...（空值也要拼，但有些实现会跳过空值，按易支付文档来）
  //    注意：易支付通常跳过空值
  const pair = sortedKeys
    .filter(k => toSign[k] !== '' && toSign[k] !== null && toSign[k] !== undefined)
    .map(k => `${k}=${toSign[k]}`)
    .join('&');
  
  // 5. 末尾加密钥 → md5 → 与 receivedSign 比较
  const expected = crypto.createHash('md5')
    .update(pair + key)
    .digest('hex');
  
  return expected.toLowerCase() === receivedSign.toLowerCase();
}
```

### 1.6 测试回调（上线前必做）

```bash
# 本地模拟回调（mock 模式）
curl "http://localhost:3000/api/orders/mock-callback?order_no=ORD123&sign=dev"

# 生产用 ngrok/frp 暴露本地端口让易支付打回调
ngrok http 3000
# 把 ngrok 给的公网地址填到 EASYPAY_NOTIFY_URL
```

---

## 二、修改前端主题色 & 品牌

### 2.1 主题色

编辑 `frontend/tailwind.config.js`：

```javascript
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {  // ← 改这里，全站按钮/高亮都会变
          DEFAULT: '#3B82F6',    // 改成你要的主色，如 '#FF6B35' 橙色
          light: '#60A5FA',
          dark: '#2563EB',
        },
        // ...
      }
    }
  }
}
```

**所有用了 `text-primary` / `bg-primary` / `border-primary` 的地方都会自动更新。**

### 2.2 站点名称 & Logo

后台 → 系统配置（或直接改 `site_config` 表的 `site_name` / `site_logo`）：

```sql
UPDATE site_config SET config_value = '我的游戏站' WHERE config_key = 'site_name';
UPDATE site_config SET config_value = '/uploads/logo.png' WHERE config_key = 'site_logo';
```

前端通过 `ConfigContext` 自动读取 `/api/config/public`，改完后台保存后刷新即生效。

### 2.3 首页横幅

编辑 `frontend/src/pages/Home.jsx` 的 Hero 区块：

```jsx
{/* 改标题、副标题、按钮文字 */}
<h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r ...">
  上千资源 ✦ 每日更新    // ← 改这里
</h1>
<p>下载即用，不再找遍全网</p>   {/* ← 副标题 */}
<a href="/category">🎮 浏览全部资源</a>   {/* ← 按钮文字 */}
```

---

## 三、新增功能模块（参考模式）

假设要加一个 **MOD 模组** 模块，按以下步骤：

### 3.1 后端

**步骤 1：建表（在 `scripts/init-db.js` 加）**

```sql
CREATE TABLE IF NOT EXISTS mods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT,
  download_urls TEXT,    -- JSON 数组，和 games 表一样
  version TEXT,
  status INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

**步骤 2：路由文件** `backend/routes/mods.js`

```javascript
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');

// 前台列表
router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM mods WHERE status=1 ORDER BY id DESC');
  res.json({ code: 200, data: rows });
});

// 详情（复用 games.js 的权限控制逻辑）
router.get('/:slug', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM mods WHERE slug=?', [req.params.slug]);
  if (!rows[0]) return res.status(404).json({ code: 404, message: 'Not Found' });
  // 权限校验...
  res.json({ code: 200, data: rows[0] });
});

// 后台
router.post('/', adminAuth, async (req, res) => { /* 创建 */ });
router.put('/:id', adminAuth, async (req, res) => { /* 更新 */ });
router.delete('/:id', adminAuth, async (req, res) => { /* 删除 */ });

module.exports = router;
```

**步骤 3：在 server.js 注册**

```javascript
const modsRoutes = require('./routes/mods');
app.use('/api/mods', modsRoutes);
```

**步骤 4：重启后端**

```bash
npm run dev    # nodemon 自动重启；否则手动 node server.js
```

### 3.2 前端

**步骤 1：新建页面** `frontend/src/pages/Mods.jsx`

```jsx
import { useEffect, useState } from 'react';
import api from '../api';

export default function Mods() {
  const [mods, setMods] = useState([]);
  
  useEffect(() => {
    api.get('/mods').then(r => setMods(r.data.data));
  }, []);
  
  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-white mb-6">MOD 模组</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {mods.map(mod => (
          <div key={mod.id} className="bg-darker rounded-lg p-4">
            <h3 className="text-white font-semibold">{mod.title}</h3>
          </div>
        ))}
      </div>
    </div>
  );
}
```

**步骤 2：在 App.jsx 加路由**

```jsx
import Mods from './pages/Mods';

// 前台路由区
<Route path="/mods" element={<Mods />} />
```

**步骤 3：后台管理页** `frontend/src/pages/admin/AdminMods.jsx`（参考 AdminGames.jsx 的模式）

### 3.3 总结：开发三步曲

```
1. 后端：SQL 建表 → routes/xxx.js 写 CRUD → server.js 注册 → 重启验证
2. 前端：pages/Xxx.jsx → App.jsx 加路由 → 浏览器验证
3. 后台：pages/admin/AdminXxx.jsx → AdminLayout 侧边栏加菜单项
```

---

## 四、对接其他支付平台

### 4.1 支付宝当面付 / Native

和易支付类似，只是签名算法不同。支付宝开放平台有官方 SDK，推荐用：

```bash
cd backend && npm install alipay-sdk-nodejs
```

```javascript
const AlipaySDK = require('alipay-sdk-nodejs');
const alipay = new AlipaySDK({
  appId: '你的应用号',
  privateKey: '应用私钥',
  alipayPublicKey: '支付宝公钥',
});

// 创建支付
const bizContent = {
  outTradeNo: order_no,
  totalAmount: '88.00',
  subject: '年卡会员',
  productCode: 'QUICK_MSECURITY_PAY', // 当面付
};
const payUrl = alipay.exec('alipay.trade.precreate', { bizContent });
// 返回二维码内容，前端生成二维码给用户扫
```

### 4.2 Stripe（海外）

```bash
cd backend && npm install stripe
```

```javascript
const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// 创建 PaymentIntent
const intent = await stripe.paymentIntents.create({
  amount: 8800,       // 分
  currency: 'cny',
  metadata: { order_no },
});
// 返回 client_secret，前端用 stripe.js 完成支付
```

### 4.3 微信支付 V3

```bash
npm install wechatpay-node-v3
```

```javascript
const WechatPay = require('wechatpay-node-v3');
const pay = new WechatPay({
  appid: 'wx...',
  mchid: '商户号',
  publicKey: fs.readFileSync('apiclient_key.pem'),
  privateKey: fs.readFileSync('apiclient_key.pem'),
});

// Native 下单
const result = await pay.transactions_native({
  description: '年卡会员',
  out_trade_no: order_no,
  amount: { total: 8800 },
});
// 返回 code_url，生成二维码
```

---

## 五、SQLite → MySQL 迁移（可选，后期量大了再考虑）

sql.js 够用很久，但如果 DAU 过万考虑迁移到 MySQL。步骤：

```bash
# 1. 安装 MySQL 驱动
cd backend && npm install mysql2

# 2. 替换 config/db.js 的实现
#    sql.js 的 db.query() 返回 [rows]
#    mysql2 的 pool.query() 也返回 [rows]
#    → 接口一致，路由层几乎不用改

# 3. Docker Compose 加 MySQL 服务
#    backend 环境变量加 DB_HOST / DB_USER / DB_PASSWORD / DB_NAME

# 4. 改 server.js 启动时用 init-db.js 重新建表（MySQL 用 CREATE TABLE IF NOT EXISTS 也行）
```

**核心改动点**只有 `config/db.js`，因为路由层全部通过 `db.query(sql, [params])` 访问数据库，适配层保持了 mysql2/promise 的 `[rows]` 返回格式。

---

## 六、常用脚本 & 命令速查

```bash
# 初始化数据库（首次部署）
cd backend && node scripts/init-db.js

# 重置数据库（清空所有数据，慎用！）
rm backend/data.db && cd backend && node scripts/init-db.js

# 插入测试游戏（10 条）
cd backend && node scripts/seed-games.js

# 后端开发模式（nodemon 热重载）
cd backend && npm run dev

# 前端开发模式
cd frontend && npm run dev

# 前端生产构建
cd frontend && npm run build
# → 产物在 frontend/dist/

# Docker 一键部署
docker compose up -d --build

# Docker 查看日志
docker compose logs -f backend
docker compose logs -f nginx

# SQLite 直接操作（命令行工具）
sqlite3 backend/data.db
> .tables
> SELECT * FROM users;
> UPDATE site_config SET config_value='新站名' WHERE config_key='site_name';
> .quit

# JWT 密钥生成
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 七、安全 Checklist（上线前必做）

```
[ ] JWT_SECRET 换成随机 96 位 hex（不是默认的占位字符串）
[ ] admin 账号密码改掉（admin123 → 强密码）
[ ] .env 文件加入 .gitignore（不能提交到仓库！）
[ ] 易支付 IP 白名单配置（只允许支付平台打回调）
[ ] HTTPS 开启（Let's Encrypt 免费证书）
[ ] 防火墙只开 22 / 80 / 443
[ ] 关闭 Docker API 对外暴露端口
[ ] 服务器定期 apt update && apt upgrade
[ ] SQLite 数据库定时备份（cron）
[ ] 上传目录加文件类型白名单（已做，multer 配置了）
[ ] helmet CSP 配置不泄露 API Key
[ ] 不要用 root 用户运行容器（Dockerfile 可加 USER node）
```

---

## 八、故障排查速查

| 问题 | 排查 | 解决 |
|------|------|------|
| 登录返回 500 | `docker compose logs backend` | 大概率 SQL 语法问题（sql.js 不认 `NOW()`，改成 Node 传字符串） |
| 下载链接空的 | 后端 `/api/games/:slug` 返回了什么 `download_permission` | 看 ARCHITECTURE 五.1 的权限分支 |
| Docker 重启后数据丢了 | volume 没挂载 data.db | docker-compose.yml 加 `- ./backend/data.db:/app/data.db` |
| 前端刷新 404 | Nginx 没配 `try_files` | nginx.conf 的 `/` location 要 `try_files $uri $uri/ /index.html` |
| 图片上传失败 413 | Nginx client_max_body_size 默认 1MB | nginx.conf 加 `client_max_body_size 20m;` |
| 支付回调没到 | 易支付后台查回调日志 | 先 ngrok 本地测试，确认公网可达 |
| 支付成功但会员没到账 | 查 order_no 是否精确匹配 + 回调是否验签通过 | db.js 查 `SELECT * FROM membership_orders WHERE order_no=?` |
