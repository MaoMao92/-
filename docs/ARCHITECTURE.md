# 🎮 游戏资源站 — 技术架构文档

> 版本 v1.0.0 | 更新日期 2026-10-27

---

## 一、系统总览

```
用户浏览器
    │
    ▼
┌─────────────────────────────┐
│   Nginx :80/:443            │  ← 静态资源托管 + SPA 回退 + /api 反向代理
│   (frontend/dist)           │
└──────────┬──────────────────┘
           │ /api/*         /uploads/*
           ▼
┌─────────────────────────────┐
│   Express 后端 :3000        │  ← JWT 认证 + 权限控制 + 业务逻辑
│   helmet + cors + multer    │
└──────────┬──────────────────┘
           │ sql.js (读写同一文件)
           ▼
┌─────────────────────────────┐
│   SQLite data.db            │  ← 单文件数据库，零运维
│   + uploads/                │  ← 上传图片目录
└─────────────────────────────┘
```

**关键设计决策：**
- 选 SQLite（sql.js）而非 MySQL → 零依赖、单文件、Docker 部署最省心、数据文件可直接备份
- 前后端分离开发（Vite HMR + Express），生产同容器或分容器都行
- 下载链接权限在后端**强制控制**，前端仅做 UI 展示 → 安全不依赖前端

---

## 二、技术栈

### 后端

| 组件 | 版本 | 用途 |
|------|------|------|
| Node.js | ≥ 18 | 运行时 |
| Express | 4.18.x | Web 框架 |
| sql.js | 1.15.x | SQLite 嵌入式数据库 |
| jsonwebtoken | 9.x | JWT 签发与校验 |
| bcryptjs | 2.4.x | 密码哈希 |
| helmet | 8.x | 安全响应头（CSP/HSTS/X-Frame-Options 等）|
| cors | 2.8.x | 跨域资源共享 |
| multer | 1.4.x | multipart/form-data 文件上传 |
| dotenv | 16.x | 环境变量 |

### 前端

| 组件 | 版本 | 用途 |
|------|------|------|
| React | 18.2.x | UI 框架 |
| Vite | 5.x | 构建工具（秒级 HMR）|
| React Router | 6.21.x | 客户端路由 |
| TailwindCSS | 3.4.x | 原子化 CSS |
| axios | 1.6.x | HTTP 请求 |

### 基础设施

| 组件 | 版本 | 用途 |
|------|------|------|
| Docker | 20+ | 容器化 |
| Nginx | alpine | 反向代理 + 静态托管 |

---

## 三、项目结构

```
资源站/
├── backend/                          # Express 后端 API
│   ├── server.js                     # 入口：helmet → CORS → 路由 → 静态 uploads
│   ├── config/
│   │   └── db.js                     # sql.js 适配层（模拟 mysql2/promise 接口）
│   ├── middleware/
│   │   └── auth.js                   # JWT 校验 + admin 权限守卫
│   ├── routes/
│   │   ├── auth.js                   # 注册 / 登录（含 IP 限速器）/ profile / 改密
│   │   ├── games.js                  # ⭐ 游戏 CRUD + 前台列表 + 详情权限控制核心
│   │   ├── orders.js                 # ⭐ 创建订单 / 模拟易支付回调 / 象币购买
│   │   ├── categories.js             # 分类 CRUD
│   │   ├── faqs.js                   # FAQ 查询 + 后台管理
│   │   ├── config.js                 # 站点配置 + 仪表盘统计
│   │   ├── users.js                  # 后台用户管理
│   │   ├── announcements.js          # 公告
│   │   └── upload.js                 # 图片上传（multer）
│   ├── scripts/
│   │   ├── init-db.js                # 首次部署运行：建 9 表 + 默认数据
│   │   └── seed-games.js             # 测试游戏数据（10 条）
│   ├── data.db                       # SQLite 持久化文件（自动生成）
│   ├── uploads/                      # 上传图片目录
│   ├── .env                          # 端口/JWT密钥/SITE_URL/易支付配置
│   └── package.json
│
├── frontend/                         # Vite + React + Tailwind
│   ├── src/
│   │   ├── App.jsx                   # 路由定义（前台 + /admin 后台嵌套路由）
│   │   ├── api/index.js              # axios 实例 + token 拦截器
│   │   ├── context/                  # AuthContext（登录态）/ ConfigContext（站点配置）
│   │   ├── components/               # Header / Footer / GameCard / Layout
│   │   ├── pages/
│   │   │   ├── Home.jsx              # 首页（Hero 横幅 + 三大专区）
│   │   │   ├── GameDetail.jsx        # ⭐ 适配 download_permission 渲染 4 种 UI
│   │   │   ├── Category.jsx          # 分类列表 + 筛选
│   │   │   ├── Vip.jsx               # 会员购买 + 权益对比表
│   │   │   ├── Faq.jsx / Search.jsx / UserCenter.jsx / Login.jsx / Register.jsx
│   │   │   └── admin/                # 后台管理独立模块
│   │   │       ├── AdminLogin.jsx    # 独立登录页（校验 role=admin）
│   │   │       ├── AdminLayout.jsx   # 侧边栏布局（仪表盘/游戏/分类/订单/用户）
│   │   │       ├── Dashboard.jsx     # 8 统计卡片 + 快速操作
│   │   │       ├── AdminGames.jsx    # ⭐ CRUD + CoverUploader + MultiImageUploader
│   │   │       ├── AdminCategories.jsx
│   │   │       ├── AdminOrders.jsx
│   │   │       └── AdminUsers.jsx
│   │   └── index.css                 # Tailwind + 全局样式
│   ├── index.html
│   ├── vite.config.js                # proxy /api → 3000, /uploads → 3000
│   ├── tailwind.config.js            # primary/secondary/dark/darker 主题色
│   ├── postcss.config.js
│   └── package.json
│
├── nginx/
│   └── nginx.conf                     # SPA try_files + /api proxy + gzip + 安全头
├── Dockerfile                         # 多阶段：前端 build → Node runtime
├── docker-compose.yml                 # backend:3000 + nginx:80/443
├── .env.example                       # 生产环境变量模板
├── dev.ps1 / dev.sh                   # 一键启动前后端
└── README.md
```

---

## 四、数据库设计（SQLite，9 张表）

### 4.1 ER 关系图

```
users ──┬── membership_orders (user_id)
        ├── user_memberships   (user_id 1:1)
        └── download_logs      (user_id, game_id)

categories ──┬── games.category_ids (JSON 数组，多对多)
             └── download_logs ── games (game_id)

site_config   (key-value 表)
faqs          (前台展示)
announcements (前台展示)
```

### 4.2 表结构

#### categories（游戏分类）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 |
| name | TEXT NOT NULL | 分类名，如「角色扮演」|
| slug | TEXT UNIQUE | URL 友好标识，如 `juesebanyan` |
| icon | TEXT | 图标 |
| sort_order | INTEGER | 排序权重 |
| is_show | INTEGER | 1=显示 / 0=隐藏 |

#### games（游戏）⭐ 核心表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 |
| title | TEXT NOT NULL | 游戏标题 |
| slug | TEXT UNIQUE | URL 标识（路由 `/game/:slug`）|
| cover_image | TEXT | 封面 URL |
| images | TEXT | 游戏截图（JSON 字符串，多个 URL）|
| description | TEXT | 短描述 |
| content | TEXT | 详细内容（支持 HTML）|
| version | TEXT | 版本号 |
| size | TEXT | 文件大小 |
| language | TEXT | 默认「简体中文」|
| category_ids | TEXT | 分类 ID 数组（JSON 字符串）|
| is_hot | INTEGER | 是否热门 |
| is_free | INTEGER | ⭐ 是否免费（1 则所有人可下载）|
| is_online | INTEGER | 是否联机 |
| is_limited | INTEGER | ⭐ 是否限定资源（1 则仅终身会员可下载）|
| price | REAL | 象币价格 |
| download_urls | TEXT | 下载链接（JSON：`[{"name":"百度网盘","url":"..."}]`）|
| download_count | INTEGER | 下载计数 |
| view_count | INTEGER | 浏览计数 |
| status | INTEGER | 1=上架 / 0=下架 |

**权限字段组合逻辑：**

| is_free | is_limited | 效果 |
|---------|------------|------|
| 1 | 0 | 免费资源，所有人可下载 |
| 0 | 1 | 限定资源，**仅终身会员**可下载 |
| 0 | 0 | 会员资源，**活跃会员**（expires_at > now）可下载 |

#### users（用户）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 |
| username | TEXT UNIQUE | 用户名 |
| password | TEXT | bcrypt 哈希 |
| email / phone | TEXT | 可选 |
| avatar | TEXT | 头像 URL |
| coins | REAL | 象币余额（默认 0，管理员默认 1000）|
| role | TEXT | `user` / `admin` |
| status | INTEGER | 1=正常 / 0=禁用 |

#### user_memberships（用户会员）
| 字段 | 类型 | 说明 |
|------|------|------|
| user_id | INTEGER UNIQUE | 1:1 关联 users |
| membership_type | TEXT | `monthly`(月卡) / `yearly`(年卡) / `lifetime`(终身) |
| starts_at | TEXT | 开始时间 |
| expires_at | TEXT | 到期时间（终身会员存极远日期，如 2300-01-01）|

#### membership_orders（订单）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 |
| user_id | INTEGER | 关联 users |
| membership_type | TEXT | 购买类型 |
| amount | REAL | 金额 |
| status | TEXT | `pending` / `paid` / `cancelled` |
| order_no | TEXT UNIQUE | ⭐ 订单号（精确查找，安全关键）|
| paid_at | TEXT | 支付时间 |
| expires_at | TEXT | 购买后会员到期时间 |

#### download_logs（下载记录）
| 字段 | 类型 | 说明 |
|------|------|------|
| user_id | INTEGER | 用户 |
| game_id | INTEGER | 游戏 |
| download_url | TEXT | 下载链接（防重复统计）|
| created_at | TEXT | 下载时间 |

#### site_config（系统配置，key-value）
| config_key | 默认值 | 说明 |
|------------|--------|------|
| site_name | 游戏资源站 | 站点名称 |
| monthly_price | 28 | 月卡价格 |
| yearly_price | 88 | 年卡价格 |
| lifetime_price | 258 | 终身会员价格 |
| sponsor_text | ... | 赞助说明 |
| registration_open | 1 | 开放注册 |

#### faqs / announcements（FAQ + 公告）
结构简单，按 `sort_order` 排序，`is_show=1` 前台可见。

### 4.3 sql.js 特性注意（重要！）

1. **内存模型**：sql.js 启动时从 `data.db` 加载到内存，所有操作在内存中执行，每次 `db.run()` 后调 `db.export()` 写回磁盘。
2. **另一个 Node 进程写的数据，运行中的服务器不会自动看到** → 改完数据必须重启后端让它重新加载。
3. **SQL 方言**：用 `DATE('now')` 代替 MySQL `CURDATE()`，用 `json_each()` 代替 MySQL `JSON_CONTAINS()`。
4. **持久化**：Docker 部署时必须 volume 挂载 `data.db`，否则容器重启即丢失。

---

## 五、核心业务流程

### 5.1 下载权限控制（后端强制）

```
GET /api/games/:id
│
├─ 查询用户会员状态（JWT → user_memberships）
│
├─ is_free = 1 ?
│   └─ YES → 所有人返回完整 download_urls ✅
│
├─ is_limited = 1 ?
│   ├─ 终身会员（expires_at > 2200 年）→ 返回 ✅
│   └─ 其他 → 返回空数组 + download_permission = 'need_pay_for_limited' ❌
│
└─ 普通会员游戏（is_free=0, is_limited=0）
    ├─ 活跃会员（expires_at > now）→ 返回 ✅
    └─ 其他 → 返回空数组 + download_permission = 'need_member' ❌

未登录 → download_permission = 'need_login'
```

前端根据 `download_permission` 渲染不同 UI 分支（GameDetail.jsx 的 renderDownloadArea）。

### 5.2 会员购买流程（支付链路）

```
用户前端点「立即购买」
    │
    ▼
POST /api/orders/create  → 创建 pending 订单（存 order_no）
    │
    ▼
（接入真实易支付后：跳转支付网关 → 用户扫码 → 支付回调）
    │
    ▼
POST /api/orders/mock-callback?order_no=XXX&sign=dev
    │
    ├─ 用 order_no 精确查单（防串单：不能用"找最近 pending"）
    ├─ 防重复回调：status=paid 则跳过
    ├─ 叠加会员时长：
    │   ├─ 查现有会员 expires_at
    │   ├─ 未过期 → 从 expires_at 继续叠加
    │   └─ 已过期 → 从 now 开始计算
    └─ 更新 order.status = 'paid'，发放会员
```

### 5.3 安全机制

| 机制 | 位置 | 效果 |
|------|------|------|
| **helmet 安全头** | server.js | CSP / HSTS / X-Frame-Options / X-Content-Type-Options / Referrer-Policy |
| **JWT 认证** | middleware/auth.js | Bearer Token，7 天有效 |
| **admin 守卫** | 同上 | role != admin 拒绝访问后台路由 |
| **IP 登录限速** | routes/auth.js | 单 IP 5 次/分钟，超限返回 429 |
| **下载链接后端控制** | routes/games.js | 未授权用户拿不到 download_urls |
| **order_no 精确查单** | routes/orders.js | 防用户 A 付款开通用户 B 会员 |
| **bcrypt 密码哈希** | routes/auth.js | 不存明文密码 |

---

## 六、环境变量配置

后端 `.env` 完整参数：

```env
# ===== 服务 =====
PORT=3000
NODE_ENV=development            # development | production

# ===== JWT（生产必换！）=====
# 生成: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=xxx_随机_96_位_hex_字符串
JWT_EXPIRES_IN=7d

# ===== 上传 =====
UPLOAD_DIR=uploads

# ===== 站点（支付回调拼接）=====
SITE_URL=http://localhost:5173   # 生产换成真实域名

# ===== 易支付（接入后启用）=====
# EASYPAY_MCH_ID=12345
# EASYPAY_KEY=your_key
# EASYPAY_URL=https://api.v937.com/submit.php
```

---

## 七、默认账号

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | `admin` | `admin123` | 后台全部权限 + 终身会员 + 1000 象币 |

首次部署时 `init-db.js` 自动创建。**生产部署后请立刻修改密码！**

---

## 八、前端路由一览

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` | Home | 首页 |
| `/game/:slug` | GameDetail | 游戏详情（权限控制在后端）|
| `/category` | Category | 分类列表 |
| `/vip` | Vip | 会员购买页 |
| `/faq` | Faq | 常见问题 |
| `/search` | Search | 搜索结果 |
| `/login` | Login | 登录 |
| `/register` | Register | 注册 |
| `/user` | UserCenter | 用户中心 |
| `/admin/login` | AdminLogin | 后台登录（独立入口）|
| `/admin/dashboard` | Dashboard | 仪表盘（需 admin）|
| `/admin/games` | AdminGames | 游戏管理（需 admin）|
| `/admin/categories` | AdminCategories | 分类管理 |
| `/admin/orders` | AdminOrders | 订单管理 |
| `/admin/users` | AdminUsers | 用户管理 |

SPA 模式，所有路由回退到 `index.html`（Nginx `try_files` 配置）。
