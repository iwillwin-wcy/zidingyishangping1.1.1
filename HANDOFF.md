# 曜行（YAOXING）背包商城 — 技术交底文档

> 文档基于仓库当前代码扫描生成（2026-05-27）。不确定项已标注 **（基于代码推断，请人工确认）**。

---

## 1. 项目概述与技术栈

### 项目名称与定位

- **项目名称**：曜行 YAOXING 双肩包定制商城（仓库名 `zidingyishangping1.1.1` / `backpack-diy-miniapp`）
- **一句话定位**：微信小程序端提供「成品商城 + DIY 个性化双肩包定制 + 创作者社区 + AI 辅助配置/图案」；Node.js 后端提供标准商城 API（商品/购物车/订单/用户/地址），**DIY 定制数据目前主要停留在小程序本地，尚未入库**。

### 前端

| 项 | 实现 |
|---|---|
| 框架 | **微信原生小程序**（`project.config.json` 中 `compileType: "miniprogram"`，`libVersion: "3.6.4"`） |
| UI 库 | **无第三方 UI 组件库**；各页面使用自定义 `.wxml` + `.wxss` |
| 状态管理 | **`App.globalData` + `wx.setStorageSync`**，无 Pinia/Vuex/MobX |
| 入口 | `app.js`：`currentDesign`、`cartList`、`aiHistoryList`、`userSession` |
| 路由配置 | `app.json`（Tab：首页 / 商城 / 购物车 / 我的） |

### 后端

| 项 | 实现 |
|---|---|
| 语言/运行时 | **Node.js ≥ 18**（`scf-yaoxing-api/package.json`） |
| 框架 | **Express 4**（`scf-yaoxing-api/app.js`） |
| 项目结构 | 经典分层：`routes` → `controllers` → `services/mysqlRepo.js` → `utils/db.js` |
| 部署形态 | 目录名暗示腾讯云 SCF，但**当前 `app.js` 为 `app.listen(PORT)` 常驻 HTTP 服务**；`scf_bootstrap` 执行 `node app.js`（**非**早期文档中的 `exports.main_handler` 事件函数形态） |

### 数据库

| 项 | 实现 |
|---|---|
| 数据库 | **MySQL 8**（`mysql2` 连接池，`scf-yaoxing-api/utils/db.js`） |
| ORM | **无**；`services/mysqlRepo.js` 内手写 SQL |
| Schema | 两套 SQL 并存：`sql/mall_schema.sql`（完整，含 `users`/`addresses`）与 `sql/schema.sql`（精简版，**无 users/addresses**）。**运行时代码依赖 `mall_schema.sql` 中的表结构**（见 `mysqlRepo.upsertUserByOpenid`、`listAddresses` 等） |

### 第三方与集成

| 能力 | 状态 |
|---|---|
| 微信登录（`jscode2session`） | 后端已实现（`utils/wxLogin.js` + `POST /api/user/login`）；**小程序登录页未调用该接口** |
| 微信支付 | **未集成**；`pages/payment/payment.js` 为本地 Mock「支付成功」 |
| 短信登录 | 前端预留 `POST /auth/sms/*`；**后端无对应路由** |
| AI 大模型 | `pages/diy/diy.js` 调用云函数 `aiGateway`（**仓库内无该云函数代码**）；`services/ai.js` 预留 HTTP + Mock；`pages/ai-config` 为纯 Mock |
| Supabase | 根目录 `package.json` 依赖 + `utils/supabase.js.txt` 示例，**主流程未引用** |
| 微信云开发 | `diy.js` 中 `wx.cloud.callFunction` 需控制台开通并部署 `aiGateway` **（基于代码推断，请人工确认）** |

---

## 2. 项目目录结构与关键文件说明

### 2.1 目录树（主要文件）

```text
zidingyishangping1.1.1/
├── app.js                          # 小程序入口，globalData 初始化
├── app.json                        # 页面路由、TabBar、窗口样式
├── app.wxss                        # 全局样式
├── package.json                    # 小程序 npm 依赖（supabase 等，使用有限）
├── project.config.json             # 微信开发者工具工程配置（appid、libVersion）
├── project.private.config.json
├── sitemap.json
├── README.md                       # 一行项目说明
├── HANDOFF.md                      # 本文档
│
├── config/
│   ├── app-config.js               # 品牌、包型/颜色/配件、AI 费用、API 基址与 AI 端点占位
│   └── goods.js                    # 商城成品商品静态列表 + toMallCartItem()
│
├── utils/
│   ├── request.js                  # wx.request 封装，对接 { code, msg, data }
│   ├── price.js                    # DIY 总价 calculateTotal()
│   ├── storage.js                  # 本地存储薄封装（使用较少）
│   └── supabase.js.txt             # Supabase 示例（未接入主流程）
│
├── services/
│   └── ai.js                       # AI 配置/图案 HTTP 调用 + Mock 兜底
│
├── pages/
│   ├── home/                       # 首页：Banner、DIY 入口、热门案例、尝试拉后端商品
│   ├── mall/                       # 商城 Tab：分类筛选、加购、立即购买
│   ├── cart/                       # 购物车 Tab：勾选、结算（本地 storage）
│   ├── profile/                    # 我的：登录态、AI 历史、社区授权 inbox
│   ├── profile-edit/               # 编辑昵称/头像/背景（仅本地 session）
│   ├── login/                      # 微信授权 / 手机号验证码（后端未实现短信）
│   ├── diy/                        # ★ DIY 定制核心页（未在 app.json 注册，见 §5）
│   ├── goods-detail/               # 成品商品详情
│   ├── order-confirm/              # 确认订单（本地草稿）
│   ├── payment/                    # 支付页（Mock）
│   ├── orders/                     # 订单列表（本地 storage）
│   ├── community/                  # 创作者社区（本地 cases）
│   ├── ai-config/                  # 独立 AI 配置页（Mock，且未注册到 app.json）
│   └── ai-pattern/                 # 独立 AI 图案页（services/ai.js，未注册到 app.json）
│
└── scf-yaoxing-api/                # Node.js 后端（Express + MySQL）
    ├── app.js                      # Express 启动、路由挂载、监听 PORT
    ├── scf_bootstrap               # SCF 启动脚本：node app.js
    ├── package.json
    ├── .env                        # 本地环境变量（勿提交生产密钥）
    ├── config/
    │   ├── app.js                  # 应用名、apiPrefix、微信 appId/secret
    │   ├── database.js             # MySQL 连接池配置
    │   └── cors.js                 # CORS 白名单规则
    ├── middleware/
    │   ├── auth.js                 # Bearer Token → openid（requireAuth）
    │   └── cors.js                 # 跨域中间件
    ├── routes/                     # goods | cart | orders | user
    ├── controllers/                # 各模块 HTTP 处理
    ├── services/
    │   ├── repo.js                 # 固定返回 mysqlRepo
    │   └── mysqlRepo.js            # 全部 SQL 与业务
    ├── utils/
    │   ├── db.js                   # mysql2 连接池
    │   ├── response.js             # ok/fail 统一 JSON
    │   ├── token.js                # HMAC Token 签发/校验
    │   └── wxLogin.js              # code2session 或 mock openid
    ├── sql/
    │   ├── mall_schema.sql         # ★ 推荐使用的完整建表 + 种子数据
    │   └── schema.sql              # 精简 schema（与代码部分不一致）
    └── scripts/
        └── e2e_flow.js             # 本地 API 联调脚本（需先启动 app.js）
```

### 2.2 关键文件职责（一句话）

| 路径 | 职责 |
|------|------|
| `config/app-config.js` | 全站 DIY 选项字典、AI 文案、API `baseUrl` 与 AI/设计类端点占位 |
| `config/goods.js` | 商城「经典背包/品牌周边」静态 SKU，不支持 DIY |
| `utils/request.js` | 所有「拟对接后端」的 HTTP 封装；读取 `storage` 中 `token` |
| `utils/price.js` | 根据包型、配件、AI 费用项计算 DIY `totalPrice`（单位：元） |
| `pages/diy/diy.js` | DIY 全流程：选型、AI、加购、发布社区 |
| `pages/cart/cart.js` | 本地购物车 UI；`checkout()` 写 `checkoutDraft` |
| `pages/order-confirm/order-confirm.js` | 生成本地 `orderList` 条目 |
| `pages/payment/payment.js` | Mock 支付并清理购物车 |
| `scf-yaoxing-api/app.js` | Express 服务入口 |
| `scf-yaoxing-api/services/mysqlRepo.js` | 商品/购物车/订单/用户/地址全部数据访问 |

---

## 3. 核心功能模块与代码级实现逻辑

### 3.1 首页（`pages/home/home.js`）

- **Banner / 品牌文案**：`data.banners`、`brandPhilosophy` 等写死在页面。
- **热门案例**：`buildHotCases()` 用 `APP_CONFIG` 生成 10 条假案例；`applyCaseToDIY()` 写入 `getApp().globalData.currentDesign` 并 `navigateTo` `/pages/diy/diy`。
- **后端商品列表（部分接入）**：`loadGoodsList()` 使用**硬编码** `wx.request({ url: "http://localhost:3000/api/goods" })`，**未走** `utils/request.js`，且未使用 `APP_CONFIG.api.baseUrl`（当前为 `http://192.168.43.230:3000/api`）。返回体按「裸数组」解析，与后端标准 `{ code, msg, data }` **不一致**（见 §5）。

### 3.2 商城 Tab（`pages/mall/mall.js`）

- 数据源：`config/goods.js` 的 `GOODS_LIST`（前端静态，**不请求后端**）。
- `applyFilter()`：按 `activeCategory`（`classic` / `surrounding`）+ 关键词过滤。
- `addToCart()` / `buyNow()`：经 `toMallCartItem(goods)` 写入 `globalData.cartList` + `storage cartList`；立即购买写 `checkoutDraft`。

### 3.3 购物车（`pages/cart/cart.js`）

- **完全本地**：`onShow` 从 `app.globalData.cartList` 读取；`updateCart()` 同步 `wx.setStorageSync("cartList")`。
- `checkout()`：将勾选行写入 `checkoutDraft`（含 `items`、`totalAmount`），跳转 `order-confirm`。
- **未调用** 后端 `GET/POST /api/cart`。

### 3.4 订单与支付（本地闭环）

| 步骤 | 文件 | 函数 | 行为 |
|------|------|------|------|
| 确认订单 | `order-confirm.js` | `submitOrder()` | 生成 `id: od_${Date.now()}`，写入 `storage orderList` |
| 支付 | `payment.js` | `payNow()` | 将订单 `status` 改为 `completed`，删除已结算购物车项，**无微信支付 API** |
| 订单列表 | `orders.js` | `refresh()` | 读 `orderList`，按 tab 过滤 `pending_payment` / `completed` |

### 3.5 登录与用户（`pages/login/login.js`、`profile/profile.js`）

- **微信登录**：`wechatLogin()` → `wx.getUserProfile` → 构造 `userSession` 存本地；**不调用** `POST /api/user/login`。
- **手机号登录**：`sendCode` / `phoneLogin` 调用 `request({ url: "/auth/sms/send" })` 等；**后端无 `/auth` 路由**。
- **我的**：`profile.js` 读 `userSession`、`aiHistoryList`、`authInbox`（社区授权申请单机模拟）。

### 3.6 创作者社区（`pages/community/community.js`）

- 数据：`storage` 键 `communityCases`、`communityLikes`、`communityComments`；种子数据 `buildSeedCases()`。
- `publishCase()` 在 **`diy.js`** 中实现：DIY 完成后可选发布到 `communityCases`。
- `applyToDIY(c)`：开源作品一键把 `bagTypeId/colorId/accessoryIds` 写入 `currentDesign`。

### 3.7 AI 相关（多条并行路径）

| 入口 | 实现 | 说明 |
|------|------|------|
| `pages/diy/diy.js` | `callAIGateway()` → `wx.cloud.callFunction({ name: "aiGateway" })` | 失败则 `buildMockConfigResult` / `buildMockPatternResult` |
| `services/ai.js` | `generateConfigByAI` / `generatePatternByAI` | 请求 `APP_CONFIG.api.endpoints.*`，失败 Mock |
| `pages/ai-pattern/ai-pattern.js` | 调用 `services/ai.js` | 应用图案到 `currentDesign.aiPattern` |
| `pages/ai-config/ai-config.js` | `generateMockData()` 定时器 | **未使用** `services/ai.js`；`applyToDIY` 写 **`globalData.diyConfig`**（与 diy 页读取的 **`currentDesign` 不一致**，见 §5） |

后端 **`config/app-config.js` 中声明的** `/ai/config/generate`、`/design/save` 等：**后端未实现**。

### 3.8 后端 API 层（`scf-yaoxing-api`）

请求链路示例：

```text
HTTP → app.js (express.json + cors)
     → routes/*.js
     → controllers/*.js
     → services/repo.getRepo() → mysqlRepo.*
     → utils/db.query / 事务
```

- **认证**：`middleware/auth.js` 的 `requireAuth` 从 `Authorization: Bearer <token>` 或 `X-Yaoxing-Token` 解析 openid（`utils/token.js` HMAC）。
- **登录**：`userController.login` → `wxLogin.codeToSession(code)` → `mysqlRepo.upsertUserByOpenid` → `issue(openid)` 返回 token。

---

### 3.9 商品个性化定制（重点）

#### 用户操作流程（前端）

1. 首页 / 我的 / 社区 → 进入 **`pages/diy/diy`**（`goDIY` / `navigator` / `applyToDIY`）。
2. **选包型**：`selectBagType(e)` ← `data-id` 为 `male` / `female`（`config/app-config.js` → `baseBags`）。
3. **选颜色**：`selectColor(e)` ← `colors[].id`（须先选包型）。
4. **选配件**：`toggleAccessory(e)` ← `accessories.functional` / `decorative` 的 `id` 数组。
5. （可选）**AI 一键配置**：`handleAIConfig` → `startGenerateAIConfig` → `applyAIConfigDraft`。
6. （可选）**AI 图案**：`handleAIPattern` → `startGenerateAIPattern` → `applyAIPatternDraft`，预览区 `<image src="{{aiPattern.imageUrl}}">`。
7. **实时计价**：`updatePrice()` → `utils/price.js` 的 `calculateTotal()`。
8. **加入购物车**：`addToCart()`。
9. （可选）**发布社区**：`publishCase()` 写入本地 `communityCases`。

从首页/社区「一键应用」时，`onShow()` 读取 `app.globalData.currentDesign` 并 `setData`（`diy.js` 第 123–141 行）。

#### 前端如何采集定制参数

| 字段 | 采集位置 | 说明 |
|------|----------|------|
| `selectedBagTypeId` | `selectBagType` | 如 `male` / `female` |
| `selectedColorId` | `selectColor` | 如 `black`、`mintGreen` |
| `selectedAccessoryIds` | `toggleAccessory` | 配件 id 数组 |
| `aiPattern` | `applyAIPatternDraft` | `{ imageUrl, prompt, provider }` |
| `hasAIGeneratedConfig` | `applyAIConfigDraft` | 是否使用 AI 配置（影响加价） |
| `totalPrice` | `updatePrice` | 元，浮点两位 |

**加入购物车时组装的对象**（`diy.js` → `addToCart()`）：

```javascript
{
  id: `cart_${Date.now()}`,
  bagTypeId, colorId, accessoryIds,
  aiPattern, hasAIGeneratedConfig,
  totalPrice, count: 1,
  createdAt: "本地化时间字符串"
}
```

存入：`getApp().globalData.cartList` 与 `wx.setStorageSync("cartList")`。

商城成品加购结构不同（`config/goods.js` → `toMallCartItem`）：含 `source: "mall"`、`goodsId`、`goodsName`、`imageUrl` 等，**无 DIY 配件字段**。

#### 数据如何传递给后端

**当前实现：DIY 定制参数不传给后端。**

- 无 `POST /design/save` 实现；`APP_CONFIG.api.endpoints.saveDesign` 仅为占位。
- 购物车/订单全流程使用 **小程序本地 storage**，与 `scf-yaoxing-api` 的 `/api/cart`、`/api/orders` **未打通**。
- 若未来对接，建议在订单 `lines` 或独立 `design_json` 字段中传递如下 JSON（**建议格式，非现有 API**）：

```json
{
  "bagTypeId": "male",
  "colorId": "black",
  "accessoryIds": ["computerCompartment", "reflectiveStrip"],
  "aiPattern": {
    "imageUrl": "https://...",
    "prompt": "几何线条",
    "provider": "doubao"
  },
  "hasAIGeneratedConfig": true,
  "totalPrice": 386.9,
  "priceUnit": "CNY_YUAN"
}
```

注意：后端商品价格为 **分（int）**（`goods.price`），DIY 前端 `calculateTotal` 为 **元**，对接时需统一单位。

#### 后端如何处理和存储

- **无 DIY/设计相关表**；`mysqlRepo` 仅处理标准 SKU（`goods` 表）购物车行（`goods_id` + `quantity`）。
- 社区案例仅存小程序 **`communityCases`**，字段为 `bagTypeId`、`colorId`、`accessoryIds`、`previewHex` 等，**无服务端持久化**。

---

## 4. 数据模型与 API 接口清单

### 4.1 数据库表（以 `scf-yaoxing-api/sql/mall_schema.sql` 为准）

#### `users`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | BIGINT UNSIGNED PK | 自增主键 |
| openid | VARCHAR(64) UNIQUE | 微信用户标识 |
| nick_name | VARCHAR(50) | 昵称 |
| avatar_url | VARCHAR(500) | 头像 URL |
| created_at / updated_at | DATETIME | 时间戳 |

#### `categories`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | INT UNSIGNED PK | 分类 ID |
| name | VARCHAR(50) UNIQUE | 分类名（如双肩背包） |

#### `goods`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | BIGINT UNSIGNED PK | 商品 ID |
| name | VARCHAR(120) | 名称 |
| price | INT | **单价（分）** |
| cover | VARCHAR(500) | 封面图 |
| category_id | INT UNSIGNED FK | 分类 |
| stock | INT | 库存 |
| summary | VARCHAR(500) | 摘要 |
| detail_html | MEDIUMTEXT | 详情 HTML |

#### `cart`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | BIGINT UNSIGNED PK | 行 ID |
| openid | VARCHAR(64) | 用户 |
| goods_id | BIGINT UNSIGNED FK | 商品 |
| quantity | INT | 数量 |
| created_at / updated_at | DATETIME | 时间 |

唯一约束：`(openid, goods_id)`。

#### `orders`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | VARCHAR(40) PK | 订单号（如 `YX1730...`） |
| openid | VARCHAR(64) | 用户 |
| amount | INT | 订单总额（**分**） |
| status | VARCHAR(20) | 如 `pending` |
| address_id | BIGINT UNSIGNED NULL | 地址（下单逻辑暂未强制关联） |
| created_at / updated_at | DATETIME | 时间 |

#### `order_items`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | BIGINT UNSIGNED PK | 行 ID |
| order_id | VARCHAR(40) FK | 订单 |
| goods_id | BIGINT UNSIGNED FK | 商品 |
| name | VARCHAR(120) | 快照名称 |
| price | INT | 快照单价（分） |
| quantity | INT | 数量 |
| cover | VARCHAR(500) | 快照封面 |

#### `addresses`

| 字段 | 类型 | 含义 |
|------|------|------|
| id | BIGINT UNSIGNED PK | 地址 ID |
| openid | VARCHAR(64) | 用户 |
| receiver | VARCHAR(50) | 收件人 |
| phone | VARCHAR(20) | 手机 |
| province / city / district | VARCHAR(50) | 省市区 |
| detail | VARCHAR(255) | 详细地址 |
| is_default | TINYINT(1) | 是否默认 |
| created_at / updated_at | DATETIME | 时间 |

### 4.2 小程序本地 Storage（非 MySQL）

| Key | 内容 |
|-----|------|
| `cartList` | 购物车（含 DIY 与商城两种 item 形状） |
| `checkoutDraft` | 结算草稿 |
| `orderList` | 本地订单 |
| `userSession` | 登录态 |
| `aiHistoryList` | AI 历史 |
| `communityCases` / `communityLikes` / `communityComments` | 社区 |
| `userProfile` | 社区作者信息 |
| `authInbox` / `authOutbox` | 授权申请（单机模拟） |
| `token` | `request.js` 读取（**当前登录流程未写入**） |

### 4.3 后端 API 清单

**统一响应格式**（`utils/response.js`）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": { }
}
```

失败时 HTTP 状态码可能为 4xx/5xx，body 中 `code` 为非 0。

**Base URL**：`http://<host>:<PORT>/api`（默认 PORT=3000）

| 方法 | Path | 认证 | 功能 | 请求 | 返回 data |
|------|------|------|------|------|-----------|
| GET | `/health` | 否 | 健康检查 | — | `{ ok, name, time, store }` |
| GET | `/goods/categories` | 否 | 分类列表 | — | `[{ id, name }]` |
| GET | `/goods` | 否 | 商品列表 | Query: `categoryId?` | `[{ id, name, price, cover, categoryId, stock, summary }]` |
| GET | `/goods/:id` | 否 | 商品详情 | — | 含 `detailHtml` |
| POST | `/user/login` | 否 | 登录/注册 | Body: `{ code, nickName?, avatarUrl? }` | `{ token, openid, expiresIn }` |
| GET | `/user/me` | Bearer | 当前用户 | — | 用户对象 |
| GET | `/user/addresses` | Bearer | 地址列表 | — | 地址数组 |
| POST | `/user/addresses` | Bearer | 新增地址 | `receiver, phone, province, city, district, detail, isDefault?` | 地址对象 |
| PUT | `/user/addresses/:id` | Bearer | 更新地址 | 同上 | 地址对象 |
| DELETE | `/user/addresses/:id` | Bearer | 删除地址 | — | `{ deleted: true }` |
| GET | `/cart` | Bearer | 购物车列表 | — | `[{ goodsId, name, price, cover, quantity, stock }]` |
| POST | `/cart` | Bearer | 加购/改数量 | `{ goodsId, quantity }` | `{ saved: true }` |
| PUT | `/cart/:goodsId` | Bearer | 改数量 | Body/Query: `quantity` | `{ saved: true }` |
| DELETE | `/cart/:goodsId` | Bearer | 删除一行 | — | `{ removed: true }` |
| DELETE | `/cart/clear` | Bearer | 清空 | — | `{ cleared: true }` |
| POST | `/orders` | Bearer | 创建订单 | `{ lines: [{ goodsId, quantity }] }` 或 `{ fromCart: true }` | 订单对象含 `items` |
| GET | `/orders` | Bearer | 订单列表 | — | `[{ id, amount, status, createdAt, itemCount }]` |
| GET | `/orders/:id` | Bearer | 订单详情 | — | 含 `items[]` |

**前端占位但未实现的 API**（`config/app-config.js`）：

- `POST /ai/config/generate`
- `POST /ai/pattern/generate`
- `POST /design/save`
- `GET /design/list`
- `POST /auth/sms/send`、`POST /auth/sms/verify`（login 页使用）

---

## 5. 当前开发状态与已知问题

### 5.1 已完成（可本地演示）

| 模块 | 状态 |
|------|------|
| DIY 选型 + 预览 + 本地计价 | `pages/diy/diy.js` 可完整跑通 |
| 商城静态 SKU + 加购 | `mall` + `goods-detail` |
| 本地购物车 / 下单 / Mock 支付 | `cart` → `order-confirm` → `payment` → `orders` |
| 社区案例 CRUD（本地） | `community.js` + `diy.publishCase` |
| 后端商城 API + MySQL | `scripts/e2e_flow.js` 可验证 10 步流程（需 DB + 服务启动） |

### 5.2 未完成 / 缺陷

| 问题 | 详情 |
|------|------|
| **前后端未打通** | 购物车、订单、登录主流程均走本地 storage；仅 `home.loadGoodsList` 试探性请求后端且 URL/响应格式不一致 |
| **`app.json` 未注册关键页** | `pages/diy/diy`、`pages/ai-config/ai-config`、`pages/ai-pattern/ai-pattern` **不在** `app.json` 的 `pages` 数组中，真机/正式版可能 **无法 navigateTo**（开发者工具有时较宽松，**请人工确认**） |
| **AI 云函数缺失** | `diy.js` 依赖 `aiGateway`，仓库无 `cloudfunctions/` |
| **ai-config 与 diy 状态键不一致** | `ai-config` 写 `globalData.diyConfig`，`diy` 读 `currentDesign` |
| **双商品数据源** | 商城用 `config/goods.js`；首页/后端用 MySQL `goods`；ID 与品类体系不统一 |
| **价格单位不一致** | 后端「分」、DIY `calculateTotal`「元」 |
| **SQL 文件分裂** | `schema.sql` 缺少 `users`/`addresses`，易导致按错误脚本建库失败 |
| **SCF 端口** | 官方 Web 函数常要求 **9000**；当前 `PORT=3000` + `scf_bootstrap` 直接 `node app.js`（**部署 SCF 时需核对**） |
| **Supabase 示例含密钥形态字符串** | `utils/supabase.js.txt` 不应作为生产配置 |

### 5.3 资质与支付阻塞（业务侧）

- **微信支付**：代码中无 `wx.requestPayment`；`payment.payNow()` 仅改本地订单状态并提示「支付成功」。
- **微信登录与后端**：后端已支持 `code` 登录，小程序仍用 `getUserProfile` 本地会话，**无法与后端订单用户关联**。
- **公司资质未下**：上线、商户号、支付、短信、正式 `WX_APPID`/`WX_APPSECRET` 均待在环境变量与小程序后台配置；当前 `.env` 中 `WX_APPID`/`WX_APPSECRET` 为空时，`wxLogin` 走 **mock openid**（与 `e2e_flow.js` 一致）。

### 5.4 Mock / 待替换逻辑汇总

| 位置 | Mock 行为 |
|------|-----------|
| `pages/payment/payment.js` | `payNow()` 直接完成订单 |
| `pages/diy/diy.js` | `buildMockConfigResult` / `buildMockPatternResult` |
| `services/ai.js` | catch 后返回 mock 方案 |
| `pages/ai-config/ai-config.js` | `generateMockData()` |
| `scf-yaoxing-api/utils/wxLogin.js` | 无 appId/secret 时 `mock_<hash>` openid |
| `order-confirm.js` | 固定演示地址，无地址管理 UI 对接后端 |

---

## 6. 部署与运行指南

### 6.1 小程序本地开发

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. 导入项目根目录 `zidingyishangping1.1.1`。
3. `project.config.json` 中 `appid` 为 `wx7c5368451d9ebe8c`（**请确认是否为你的小程序 AppID**）。
4. 详情 → 本地设置：可关闭 URL 校验（`urlCheck: false` 已配置）以便访问内网 API。
5. **先将 `pages/diy/diy` 等补进 `app.json`** 再测 DIY 跳转（见 §5.2）。

根目录可选 npm（Supabase 等）：`npm install`（主流程不依赖构建）。

### 6.2 后端本地开发

```bash
cd scf-yaoxing-api
npm install
# 初始化数据库（推荐）
mysql -u root -p < sql/mall_schema.sql
cp .env.example   # 若无则参考下方变量说明编辑 .env
npm start          # 默认 http://127.0.0.1:3000/api
```

联调脚本（需服务已启动）：

```bash
node scripts/e2e_flow.js
```

### 6.3 环境变量（`scf-yaoxing-api/.env`）

| 变量 | 用途 | 说明 |
|------|------|------|
| `PORT` | HTTP 端口 | 默认 `3000` |
| `MYSQL_HOST` / `MYSQL_PORT` | 数据库连接 |  |
| `MYSQL_USER` / `MYSQL_PASSWORD` | 凭据 | **勿将生产密码提交 Git** |
| `MYSQL_DATABASE` | 库名 | 默认 `yaoxing` |
| `MYSQL_POOL` | 连接池大小 | 默认 `10` |
| `TOKEN_SECRET` | JWT 替代 HMAC 密钥 | 生产必须更换 |
| `WX_APPID` / `WX_APPSECRET` | 微信 `jscode2session` | 空则 mock 登录 |
| `CORS_ORIGINS` | 额外 CORS 域名 | 逗号分隔 |

小程序侧：`config/app-config.js` 的 `api.baseUrl` 需改为函数 URL 或服务器公网地址。

### 6.4 托管与部署方式

| 组件 | 当前形态 |
|------|----------|
| 小程序 | 微信开发者工具上传（**未见 CI 配置**） |
| 后端 | 目录 `scf-yaoxing-api` 面向 **腾讯云 SCF**（`scf_bootstrap` + zip 上传）；亦可普通 Node 进程 + MySQL 自建 |
| 数据库 | 自建 MySQL 或云数据库（**基于代码推断，请人工确认生产实例**） |

SCF 上传注意：zip 根目录含 `app.js`、`package.json`、`scf_bootstrap`；Linux 下 `chmod +x scf_bootstrap`；核对控制台函数类型（Web 函数 vs 事件函数）与监听端口。

---

## 7. 下一阶段开发建议

### 7.1 建议优先处理（P0）

1. **修复 `app.json` 页面注册**：加入 `diy`、`ai-config`、`ai-pattern`、`community`（若需独立入口）等。
2. **统一前后端契约**：`utils/request.js` + `APP_CONFIG.api.baseUrl` 对接 `/api/*`；登录改为 `wx.login` → `POST /api/user/login` → 存储 `token`。
3. **打通购物车/订单**：小程序 `cartList` 与 `/api/cart`、`/api/orders` 同步；DIY 订单需扩展 `order_items` 或新表 `design_orders` 存储定制 JSON。
4. **DIY 数据持久化**：实现 `POST /design/save`、订单行携带 `designSnapshot`。
5. **支付**：资质就绪后接入 `wx.requestPayment`，后端增加预下单/回调接口；删除 `payment.payNow` Mock 路径或加 `MOCK_PAY` 开关。
6. **数据库脚本单一化**：以 `mall_schema.sql` 为准，删除或合并 `schema.sql`，避免建表缺失。

### 7.2 技术债务与重构建议

| 项 | 建议 |
|----|------|
| 双商品源 | 商城列表改拉 `GET /api/goods`，废弃或仅作离线兜底 `config/goods.js` |
| 价格单位 | 全链路统一为「分」或前端展示层格式化 |
| AI 入口收敛 | 只保留 `services/ai.js` 或云函数一条路径；补齐 `aiGateway` 或 HTTP 实现 |
| `globalData` 键名 | 统一 `currentDesign`，删除 `diyConfig` |
| `home.loadGoodsList` | 改用 `request('/goods')` 并解析 `data` 字段 |
| 地址 | `order-confirm` 对接 `GET/POST /api/user/addresses` |
| SCF 部署 | 明确 Web 函数（9000 + bootstrap）或事件函数（`main_handler`）一种；与现 `app.listen` 对齐 |
| 安全 | `.env` 进 `.gitignore`；轮换已出现在示例文件中的第三方 URL/Key |

### 7.3 建议迭代顺序（P1/P2）

- **P1**：社区案例后端化、图片上传 COS、AI 图案存对象存储。
- **P2**：短信登录、会员等级、埋点与监控、Supabase 是否保留的架构决策。

---

## 附录：快速定位表

| 想改… | 打开 |
|--------|------|
| DIY 选项与价格 | `config/app-config.js` |
| DIY 页面逻辑 | `pages/diy/diy.js` |
| 购物车本地逻辑 | `pages/cart/cart.js` |
| API 基址 | `config/app-config.js` → `api.baseUrl` |
| 后端路由 | `scf-yaoxing-api/app.js` + `routes/*` |
| SQL | `scf-yaoxing-api/sql/mall_schema.sql` |
| 联调 | `scf-yaoxing-api/scripts/e2e_flow.js` |

---

*文档维护：请在架构或 API 变更后同步更新本节与 §4。*
