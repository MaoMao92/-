# 🎮 游戏资源站

一个功能完整的游戏资源下载网站，包含前台展示、会员系统、后台管理三大模块。基于 **Express + Vite/React + SQLite** 构建，零配置即可本地运行，生产环境可一键 Docker 部署。

## 📋 功能清单

### 前台（http://localhost:5173）
- ✅ 首页（三大专区 + 会员推广 + 最新资源）
- ✅ 分类列表页（按类型/权限筛选）
- ✅ 游戏详情页（图片、简介、配置、权限下载控制）
- ✅ 会员购买页（月卡/年卡/终身）
- ✅ 会员中心（订单记录、会员到期）
- ✅ 搜索、FAQ、登录注册

### 后台管理（http://localhost:5173/admin/login）
- ✅ 仪表盘（统计数据 + 快速操作）
- ✅ 游戏管理（增删改查 + 分类/权限/标记）
- ✅ 分类管理
- ✅ 订单管理
- ✅ 管理员账号（admin / admin123）

### 后端 API（http://localhost:3000）
- ✅ 注册/登录/JWT 认证
- ✅ **权限控制核心**：下载链接按会员等级返回（未登录→空链接）
- ✅ 模拟易支付订单 + 回调验签 + 会员时长叠加
- ✅ 后台管理员鉴权中间件

---

## 🚀 快速开始（开发模式）

### 1. 启动后端（端口 3000）

```bash
cd backend
npm install
npm run init-db      # 首次运行：初始化数据库 + 9张表 + 默认数据
npm run seed-games   # 可选：插入 10 条测试游戏数据
npm start            # 启动 API 服务
```

### 2. 启动前端（端口 5173）

```bash
cd frontend
npm install
npm run dev          # Vite 开发服务器，自动代理 /api 到后端
```

### 3. 一键启动（Windows）

```powershell
.\dev.ps1
```

### 4. 默认账号

| 角色 | 用户名 | 密码 | 说明 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 已预充 1000 象币 |

---

## 🔐 权限控制说明

下载链接的可见性由后端强制控制（不是前端隐藏）：

| 游戏类型 | 游客 | 普通用户 | 月卡 | 年卡 | 终身 |
|----------|------|---------|------|------|------|
| 免费资源 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 非限定 | ❌ | ❌ | ✅ | ✅ | ✅ |
| 限定资源 | ❌ | ❌ | ❌ | ❌ | ✅ |

- 后端 `GET /api/games/:id` 接口按登录状态 + 会员等级决定是否返回 `download_urls`
- 未授权用户拿到的是 **空数组 `[]`**，以及 `download_permission` 字段告知前端该展示什么 UI
- 前端据此显示"请登录"/"开通会员"/"升级终身"等引导按钮

---

## 🐳 Docker 部署（生产环境）

### 方式一：Docker Compose（推荐）

```bash
# 1. 修改 .env 里的 JWT_SECRET 和 SITE_URL
cp .env.example .env
# 编辑 .env 填入真实值

# 2. 一键启动
docker compose up -d --build

# 3. 查看日志
docker compose logs -f backend
docker compose logs -f nginx
```

### 方式二：宝塔面板

1. **前端**：`cd frontend && npm run build`，把 `frontend/dist/` 上传到宝塔网站目录
2. **后端**：`cd backend && pm2 start server.js --name game-api`
3. **Nginx**：用本项目 `nginx/nginx.conf` 改改 server_name 即可
4. **SSL**：宝塔一键申请 Let's Encrypt 证书

### 方式三：PM2 原生部署

```bash
# 后端
cd backend
npm install --omit=dev
pm2 start server.js --name game-api

# 前端（先构建）
cd frontend
npm install
npm run build
# 用 Nginx 或 serve 托管 frontend/dist/
npx serve frontend/dist -l 80
```

---

## 📁 目录结构

```
资源站/
├── backend/              # Express 后端
│   ├── server.js            入口
│   ├── config/db.js         sql.js 适配层（零配置）
│   ├── middleware/auth.js   JWT + admin 中间件
│   ├── routes/              所有路由
│   │   ├── auth.js          注册/登录/资料
│   │   ├── games.js         游戏列表/详情/增删改 + 权限控制 ⭐
│   │   ├── orders.js       会员订单 + 模拟支付回调
│   │   └── ...
│   ├── scripts/init-db.js   首次建表
│   ├── scripts/seed-games.js 插入测试数据
│   ├── data.db              SQLite 数据库文件（自动创建）
│   └── .env                 配置（JWT/端口等）
│
├── frontend/             # Vite + React 前端
│   ├── src/
│   │   ├── pages/           11 个页面
│   │   │   ├── Home.jsx
│   │   │   ├── GameDetail.jsx  ⭐ 适配后端权限字段
│   │   │   ├── admin/          后台管理 5 个页面
│   │   │   └── ...
│   │   ├── api/index.js     axios + token 拦截器
│   │   ├── context/         Auth + Config 全局状态
│   │   └── components/
│   └── vite.config.js       含 /api 代理到后端
│
├── nginx/nginx.conf      生产环境 Nginx 配置
├── Dockerfile            后端 + 前端多阶段构建
├── docker-compose.yml    Nginx + backend 一键编排
├── dev.ps1 / dev.sh      一键启动前后端
└── README.md
```

---

## 🔧 常见问题

**Q: 数据库用的什么？上线要换 MySQL 吗？**
A: 默认 sql.js（纯 JS SQLite），单文件零配置。上线想换 MySQL 只需改 `backend/config/db.js` 一层，路由代码不用动（所有路由用的都是 `db.query(sql, params)` 统一接口）。

**Q: 怎么接真实易支付？**
A: 改 `backend/.env` 填入 `EASYPAY_MCH_ID` 和 `EASYPAY_KEY`，然后把 `routes/orders.js` 里 `mock-callback` 替换为真实易支付验签逻辑。核心流程（下单→验签→叠加会员时长→防重复回调）已实现。

**Q: 下载链接安全吗？**
A: 安全。下载链接只存在数据库里，后端接口按会员等级决定是否返回，前端不硬编码任何下载链接。后端返回空数组就是没权限。

**Q: 想部署到 Vercel？**
A: 后端不适合（sql.js 不兼容 serverless），建议部署到宝塔/阿里云/腾讯云。前端可以单独放 Vercel，后端独立部署，把 Vercel 的 `VITE_API_BASE` 指到后端地址。

---

## 📊 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vite 5 + React 18 + React Router 6 + TailwindCSS 3 |
| 后端 | Node.js 20 + Express 4 + JWT |
| 数据库 | sql.js（本地）→ MySQL（生产可选） |
| 部署 | Docker Compose / PM2 + Nginx / 宝塔 |

---

## ⚠️ 合规声明

本项目仅供学习交流使用。请注意下载链接仅存数据库、不存储任何盗版资源。实际运营时请确保内容来源合法合规。
