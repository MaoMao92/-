# 🎮 游戏资源站 — API 参考文档

> Base URL：`http://localhost:3000`（开发）或 `https://yourgame.com/api`（生产）
> 
> 所有响应格式：`{ "code": 200, "message": "ok", "data": {...} }`
> 
> 需要认证的接口在请求头加：`Authorization: Bearer <JWT Token>`

---

## 一、认证接口

### 1.1 注册
```
POST /api/auth/register
```
**请求体**
```json
{
  "username": "testuser",      // 3-20 字符
  "password": "secret123",     // 至少 6 位
  "email": "optional@test.com" // 可选
}
```
**响应**
```json
{
  "code": 200,
  "message": "注册成功",
  "data": { "id": 2, "username": "testuser" }
}
```

### 1.2 登录 ⚠️（带 IP 限速，5 次/分钟）
```
POST /api/auth/login
```
**请求体**
```json
{ "username": "admin", "password": "admin123" }
```
**响应**
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "username": "admin",
      "coins": 1000,
      "role": "admin"
    }
  }
}
```
**超限响应（429）**
```json
{ "code": 429, "message": "尝试次数过多，请 30 秒后再试" }
```

### 1.3 获取当前用户资料 🔒
```
GET /api/auth/profile
```
**响应**
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "username": "admin",
    "email": null,
    "phone": null,
    "avatar": null,
    "coins": 1000,
    "role": "admin",
    "membership": {
      "type": "lifetime",
      "expires_at": "2300-01-01 00:00:00",
      "is_active": true,
      "days_left": null
    }
  }
}
```

### 1.4 修改密码 🔒
```
POST /api/auth/change-password
```
**请求体**
```json
{ "old_password": "admin123", "new_password": "newpass456" }
```

### 1.5 修改资料 🔒
```
PUT /api/auth/profile
```
**请求体**
```json
{ "email": "new@email.com", "avatar": "https://...", "phone": "138..." }
```

---

## 二、游戏接口

### 2.1 前台 — 游戏列表
```
GET /api/games
```
**查询参数**
| 参数 | 类型 | 说明 |
|------|------|------|
| page | int | 页码，默认 1 |
| page_size | int | 每页数量，默认 12 |
| category_id | int | 分类筛选 |
| keyword | string | 搜索关键词（标题）|
| is_hot | 0/1 | 热门筛选 |
| is_free | 0/1 | 免费筛选 |
| is_online | 0/1 | 联机筛选 |
| is_limited | 0/1 | 限定筛选 |
| sort | string | 排序：`newest`/`hot`/`downloads` |
| section | string | 区块：`hot`/`free`/`newest`（用于首页分区）|

**响应（section=hot 示例）**
```json
{
  "code": 200,
  "data": {
    "list": [
      {
        "id": 1,
        "title": "艾尔登法环",
        "slug": "elden-ring",
        "cover_image": "https://...",
        "is_hot": 1,
        "is_free": 0,
        "is_limited": 0,
        "price": 0,
        "download_count": 1523,
        "view_count": 8921
      }
    ],
    "total": 10,
    "page": 1,
    "page_size": 12
  }
}
```

### 2.2 前台 — 游戏详情 ⭐（权限控制核心）
```
GET /api/games/:slug
```
**响应（4 种分支）**

**分支 A：免费游戏 → 所有人**
```json
{
  "code": 200,
  "data": {
    "...": "...",
    "is_free": 1,
    "download_permission": "granted",
    "download_urls": [
      { "name": "百度网盘", "url": "https://pan.baidu.com/s/xxx" }
    ]
  }
}
```

**分支 B：会员游戏 + 活跃会员 → granted**
```json
{ "download_permission": "granted", "download_urls": [...] }
```

**分支 C：未登录 → need_login**
```json
{
  "download_permission": "need_login",
  "download_urls": []
}
```

**分支 D：普通用户看会员游戏 → need_member**
```json
{
  "download_permission": "need_member",
  "download_urls": []
}
```

**分支 E：普通会员看限定游戏 → need_pay_for_limited**
```json
{
  "download_permission": "need_pay_for_limited",
  "download_urls": []
}
```

### 2.3 后台 — 游戏列表 🔒 admin
```
GET /api/games/admin/list
```
**查询参数**：`page`, `page_size`, `keyword`, `status`
**响应**：包含完整字段（含敏感的 download_urls）

### 2.4 后台 — 创建游戏 🔒 admin
```
POST /api/games
```
**请求体**
```json
{
  "title": "黑神话：悟空",
  "slug": "black-myth-wukong",
  "cover_image": "/uploads/games/xxx.jpg",
  "images": ["/uploads/games/1.jpg", "/uploads/games/2.jpg"],
  "description": "国产 3A 动作冒险",
  "content": "<p>详细内容，支持 HTML</p>",
  "version": "1.0.0",
  "size": "65GB",
  "language": "简体中文",
  "category_ids": [1, 2],
  "is_hot": 1,
  "is_free": 0,
  "is_online": 0,
  "is_limited": 0,
  "price": 0,
  "download_urls": [
    { "name": "百度网盘", "url": "https://..." },
    { "name": "阿里云盘", "url": "https://..." }
  ],
  "status": 1
}
```

### 2.5 后台 — 更新 / 删除游戏
```
PUT    /api/games/:id      （请求体同创建）
DELETE /api/games/:id
GET    /api/games/admin/:id （单条详情）
```

---

## 三、分类接口

### 3.1 前台
```
GET /api/categories          # 所有显示的分类
```
**响应**
```json
{
  "code": 200,
  "data": [
    { "id": 1, "name": "角色扮演", "slug": "juesebanyan", "sort_order": 1 }
  ]
}
```

### 3.2 后台 🔒 admin
```
POST   /api/categories        # 创建：{ name, slug, icon, sort_order }
PUT    /api/categories/:id    # 更新
DELETE /api/categories/:id
GET    /api/categories/all    # 含隐藏的全部分类
```

---

## 四、订单 & 支付接口

### 4.1 获取会员价格表
```
GET /api/orders/prices
```
**响应**
```json
{
  "code": 200,
  "data": [
    { "id": 1, "membership_type": "monthly", "price": 28, "days": 30, "name": "月卡" },
    { "id": 2, "membership_type": "yearly",  "price": 88, "days": 365, "name": "年卡", "is_popular": 1 },
    { "id": 3, "membership_type": "lifetime","price": 258, "days": null, "name": "终身会员" }
  ]
}
```

### 4.2 创建会员订单 🔒
```
POST /api/orders/create
```
**请求体**
```json
{ "membership_type": "yearly" }   // monthly | yearly | lifetime
```
**响应**
```json
{
  "code": 200,
  "data": {
    "order_no": "ORD1732587600001",
    "amount": 88,
    "status": "pending",
    "payment_url": null     // 接入易支付后这里返回支付网关 URL
  }
}
```

### 4.3 模拟支付回调（开发用）
```
GET /api/orders/mock-callback?order_no=ORD1732587600001&sign=dev
```
**真实支付时替换为：** 易支付服务器回调 → 后端验签 → 更新订单 → 发放会员

### 4.4 象币直接购买（开发测试用）🔒
```
POST /api/orders/purchase
```
**请求体**
```json
{ "membership_type": "yearly" }
```
用象币直接扣费（不走支付网关），方便开发测试。

### 4.5 我的订单 🔒
```
GET /api/orders/my?page=1
```

### 4.6 后台订单列表 🔒 admin
```
GET /api/orders/admin/list?page=1&status=paid
```

---

## 五、图片上传接口

### 5.1 单图上传 🔒
```
POST /api/upload/image
Content-Type: multipart/form-data
Body: file=<文件>
```
**限制**
- 格式：jpg / jpeg / png / gif / webp
- 大小：≤ 10MB

**响应**
```json
{
  "code": 200,
  "data": {
    "url": "/uploads/games/1732587600001-abcd1234.jpg",
    "filename": "1732587600001-abcd1234.jpg",
    "size": 245678
  }
}
```

### 5.2 多图批量上传 🔒
```
POST /api/upload/images
Content-Type: multipart/form-data
Body: files=<文件1>, files=<文件2>, ...
```
**响应**
```json
{
  "code": 200,
  "data": {
    "urls": ["/uploads/...", "/uploads/..."],
    "count": 2
  }
}
```

---

## 六、系统配置接口

### 6.1 公开配置
```
GET /api/config/public
```
**响应**
```json
{
  "code": 200,
  "data": {
    "site_name": "游戏资源站",
    "site_logo": "",
    "site_description": "游戏资源下载站",
    "monthly_price": "28",
    "yearly_price": "88",
    "lifetime_price": "258",
    "registration_open": "1"
  }
}
```

### 6.2 仪表盘统计 🔒 admin
```
GET /api/config/dashboard/stats
```
**响应**
```json
{
  "code": 200,
  "data": {
    "gameCount": 10,
    "userCount": 2,
    "orderCount": 0,
    "paidOrderCount": 0,
    "totalRevenue": 0,
    "hotGameCount": 5,
    "todayDownloads": 0,
    "todayRegistrations": 2,
    "latestGames": [{ "id": 10, "title": "...", "created_at": "..." }],
    "latestUsers": [{ "id": 2, "username": "...", "created_at": "..." }]
  }
}
```

### 6.3 后台配置管理 🔒 admin
```
GET  /api/config/admin           # 所有配置
PUT  /api/config/batch           # 批量更新：{ site_name: "新名称", ... }
```

---

## 七、FAQ & 公告接口

### 7.1 前台 FAQ
```
GET /api/faqs
```
返回 `is_show=1` 的 FAQ，按 sort_order 排序。

### 7.2 前台公告
```
GET /api/announcements?limit=5
```
### 7.3 后台管理（FAQ / 公告）🔒 admin
```
GET    /api/faqs/all                  # 全部含隐藏
POST   /api/faqs                      # 创建
PUT    /api/faqs/:id                  # 更新
DELETE /api/faqs/:id

# announcements 同理
```

---

## 八、用户管理接口（仅后台）

```
GET    /api/users?page=1&keyword=         # 用户列表
PUT    /api/users/:id/status              # 启用/禁用
PUT    /api/users/:id/coins               # 调整象币 { "coins": 100 }
PUT    /api/users/:id/role                # 修改角色 { "role": "admin" }
DELETE /api/users/:id
GET    /api/users/:id/downloads           # 用户下载记录
```

---

## 九、错误码速查

| code | 含义 |
|------|------|
| 200 | 成功 |
| 400 | 参数错误 / 用户名或密码错误 |
| 401 | 未登录 / Token 无效 |
| 403 | 无权限（非 admin 访问后台）|
| 404 | 资源不存在 |
| 429 | 请求过多（IP 限速）|
| 500 | 服务器内部错误 |

---

## 十、curl 快速测试

```bash
# 健康检查
curl http://localhost:3000/api/health

# 登录拿 Token
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | jq -r '.data.token')
echo "Token: $TOKEN"

# 拿会员价格表
curl http://localhost:3000/api/orders/prices

# 游戏列表（热门）
curl "http://localhost:3000/api/games?section=hot"

# 游戏详情
curl http://localhost:3000/api/games/elden-ring

# 带 Token 的请求
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/auth/profile
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/config/dashboard/stats
```
