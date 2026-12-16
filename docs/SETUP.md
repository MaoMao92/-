# 🎮 游戏资源站 — 搭建教程

> 从零开始，两种模式：本地开发（推荐调试用）/ Docker 生产部署

---

## 一、前置要求

### 本地开发

| 依赖 | 最低版本 | 检查命令 |
|------|----------|----------|
| Node.js | 18+ | `node -v` |
| npm | 9+ | `npm -v` |

### Docker 部署

| 依赖 | 说明 |
|------|------|
| Docker Engine | 20+ | `docker --version` |
| Docker Compose | v2 | `docker compose version` |

---

## 二、本地开发模式（推荐）

### 2.1 克隆 & 安装

```bash
# 进入项目目录
cd 资源站

# 后端依赖
cd backend
npm install

# 前端依赖
cd ../frontend
npm install
```

### 2.2 初始化数据库

```bash
cd ../backend

# 首次运行：建表 + 插入默认数据（分类/管理员/FAQ/配置）
node scripts/init-db.js

# 可选：插入 10 条测试游戏数据
node scripts/seed-games.js
```

执行完你会看到：
```
🎉 SQLite 数据库初始化完成！
默认管理员: admin / admin123
数据库文件: 资源站/backend/data.db
```

### 2.3 配置环境变量

`backend/.env` 文件（已预置开发默认值，一般不用改）：

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=6f375ab20cf0...（已生成的随机串）
JWT_EXPIRES_IN=7d
UPLOAD_DIR=uploads
SITE_URL=http://localhost:5173
```

### 2.4 启动服务

**方式 A：分别启动（开发时推荐，可看到各自日志）**

```bash
# 终端 1 — 后端（Express API）
cd backend
npm run dev           # nodemon 自动重启

# 终端 2 — 前端（Vite HMR）
cd frontend
npm run dev
```

**方式 B：Windows PowerShell 一键启动**

```powershell
.\dev.ps1
```

**方式 C：Shell 一键启动（Linux/macOS/WSL）**

```bash
./dev.sh
```

### 2.5 启动成功标志

| 服务 | 地址 | 日志标志 |
|------|------|----------|
| 后端 API | http://localhost:3000 | `🚀 服务器运行在 http://localhost:3000` |
| 前端页面 | http://localhost:5173 | `VITE ready in XXX ms` |
| 后台管理 | http://localhost:5173/admin/login | 独立登录页 |
| 健康检查 | http://localhost:3000/api/health | `{"code":200,"message":"ok"}` |

### 2.6 验证全流程

用 admin / admin123 登录 → 浏览游戏 → 进后台管理游戏 → 上传图片，跑通一遍。

### 2.7 常见本地问题

| 问题 | 原因 | 解决 |
|------|------|------|
| 后端报 `EADDRINUSE` | 3000 端口被占 | `netstat -ano | findstr :3000` → kill 进程 |
| 前端报 `EADDRINUSE` | 5173 端口被占 | Vite 会自动换端口并提示 |
| DB 重启后数据丢失 | 独立进程写了 db.js 后没重启 | 改完数据后 `Ctrl+C` 停后端再重启 |
| `ReferenceError: $ is not defined` | 浏览器控制台 JS 错误 | 一般是 Tailwind/PostCSS 缓存脏了 → `npm run build` 清 |
| PowerShell JSON 转义失败 | 测试 API 时的 curl 命令 | 用 curl.exe 或者 Node.js 脚本测 |

---

## 三、Docker 生产部署（服务器）

### 3.1 服务器前置

| 项 | 要求 |
|------|------|
| 系统 | Ubuntu 22.04 / CentOS 8 / Debian 12（任意 Linux）|
| CPU / 内存 | 最低 1 核 2G（单机够用）|
| Docker | 20+（含 compose v2）|
| 域名 | 可选（建议备案 + HTTPS）|

安装 Docker（如果没有）：

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# 验证
docker --version
docker compose version
```

### 3.2 上传项目

```bash
# 方式 A：Git 克隆
git clone <你的仓库地址> /opt/game-site
cd /opt/game-site

# 方式 B：直接 scp/rsync 上传整个项目目录
```

### 3.3 配置生产环境变量

```bash
cd /opt/game-site

# 复制模板
cp .env.example .env

# 编辑生产值
nano .env
```

内容改为：

```env
JWT_SECRET=<重新生成一个随机 96 位 hex>
# 生成命令: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

SITE_URL=https://yourgame.com        # 你的真实域名
NODE_ENV=production
```

### 3.4 构建 & 启动（一行命令）

```bash
cd /opt/game-site
docker compose up -d --build
```

首次构建过程：
```
[+] Building 85.2s (14/14) FINISHED
 => [backend] 45.2s
 => [frontend-builder] 30.1s
[+] Running 3/3
 ✔ Network game-site_default  Created
 ✔ Container game-api         Started
 ✔ Container game-nginx       Started
```

### 3.5 验证

```bash
# 查看容器状态
docker compose ps

# 查看日志
docker compose logs -f backend
docker compose logs -f nginx

# 测试 API
curl http://localhost/api/health     # Nginx → backend 代理正常
curl http://localhost/               # 前端页面正常
```

### 3.6 日常运维命令

```bash
# 查看状态
docker compose ps

# 查看后端实时日志
docker compose logs -f backend --tail=200

# 查看前端实时日志
docker compose logs -f nginx --tail=200

# 重启服务（代码更新后）
docker compose up -d --build

# 仅重启后端（SQLite 数据不丢）
docker compose restart backend

# 停止所有服务
docker compose down

# 停止并删除容器（但保留数据卷！）
docker compose down

# ⚠️ 彻底清空（慎用，会删数据）
docker compose down -v
```

### 3.7 Nginx 配置修改

编辑 `nginx/nginx.conf`，改完后重启 nginx 容器：

```nginx
server {
    listen 80;
    server_name yourgame.com www.yourgame.com;   # 改成你的域名
    ...
}
```

```bash
docker compose restart nginx
```

### 3.8 HTTPS 配置（强烈建议）

**推荐用 certbot + Let's Encrypt 免费证书：**

```bash
# 宿主机安装 certbot
apt update && apt install -y certbot python3-certbot-nginx

# 申请证书（自动配置 Nginx）
certbot --nginx -d yourgame.com -d www.yourgame.com
# 按提示输入邮箱，同意协议，选「自动跳转 HTTPS」
```

certbot 会自动修改 nginx 配置加上 443 SSL server block。

**或者把证书文件放进 nginx 容器：**

```bash
# 创建 ssl 目录
mkdir -p ./ssl
# 把 fullchain.pem 和 privkey.pem 放进去

# docker-compose.yml 加 volume：
# volumes:
#   - ./ssl:/etc/nginx/ssl:ro

# 然后在 nginx.conf 里启用 443 server block（文件底部有注释示例）
```

### 3.9 SQLite 数据备份

数据在 `./backend/data.db`，直接拷贝即可：

```bash
# 备份
cp ./backend/data.db ./backup-$(date +%Y%m%d).db

# 还原
cp ./backup-20261027.db ./backend/data.db
docker compose restart backend
```

建议写个 cron 定时备份：

```bash
crontab -e
# 每天凌晨 3 点备份
0 3 * * * cd /opt/game-site && cp backend/data.db backups/data-$(date +\%Y\%m\%d).db
```

### 3.10 服务器安全加固（生产必做）

```bash
# 1. 修改 SSH 端口 + 禁用 root 密码登录
# /etc/ssh/sshd_config → Port 2222, PasswordAuthentication no

# 2. 配置防火墙（只开 22/80/443）
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable

# 3. 修改 admin 默认密码！（进后台 → 用户管理 → 改密码）

# 4. 关闭 Docker API 远程访问（默认就是关的，别乱开）

# 5. 定期 apt update && apt upgrade
```

---

## 四、前端生产构建（独立部署）

如果你不想用 Docker，也可以分别部署：

```bash
# 前端构建产物
cd frontend
npm run build
# 产物在 frontend/dist/，扔到任何静态托管（Nginx/Apache/CDN）

# 后端直接跑
cd backend
NODE_ENV=production node server.js
# 建议用 pm2 守护
npm install -g pm2
pm2 start server.js --name game-api
pm2 save && pm2 startup
```

---

## 五、端口 & 目录对照表

| 服务 | 开发端口 | 生产端口 | 目录 |
|------|----------|----------|------|
| 前端（Vite dev）| 5173 | — | `frontend/` |
| 前端（Nginx）| — | 80/443 | `frontend/dist/` |
| 后端 API | 3000 | 3000（容器内） | `backend/` |
| SQLite | — | — | `backend/data.db` |
| 上传文件 | — | — | `backend/uploads/` |

---

## 六、快速部署 Checklist

```
[ ] Node 18+ 已安装
[ ] npm install（backend + frontend 都装了）
[ ] node scripts/init-db.js（初始化数据库）
[ ] node scripts/seed-games.js（可选，测试数据）
[ ] backend/.env 已配置（JWT_SECRET / SITE_URL）
[ ] npm run dev（前后端都起来）
[ ] http://localhost:5173 能打开
[ ] http://localhost:3000/api/health 返回 200
[ ] admin/admin123 能登录后台
[ ] 前台游客 / 会员 / 终身会员 三种权限都测了
[ ] 后台新增游戏 → 上传封面 → 前台能看到
[ ] Docker: docker compose up -d --build
[ ] Docker: https://yourgame.com 能访问
[ ] HTTPS 证书已配置
[ ] admin 默认密码已修改
[ ] 防火墙已配置（只开 22/80/443）
```
