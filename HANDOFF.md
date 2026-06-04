# 曜行（YAOXING）背包商城 — 技术交底文档

> 最后更新：2026-06-04。包含了 2026-05-30 ~ 06-01 的 HADOFF 问题修复。

---

## 0. 会话快速恢复

新对话中直接说"继续小程序前端设计协助"，本文件 + `C:\Users\huawei\Desktop\uiux设计\` 下的设计文档提供完整上下文。

**当前分支**：`main`（commit `6ad3e0d`）
**GitHub 远端**：`https://github.com/iwillwin-wcy/zidingyishangping1.1.1.git`（间歇性连接不稳定）
**废弃分支**：`uiux-optimization`（UI/UX 重设计方案已全部回退，可 `git branch -D uiux-optimization` 删除）

**设计文档位置**：`C:\Users\huawei\Desktop\uiux设计\`
- `01_网站分析/` — 7 份 Awwwards/Codrops 网站分析
- `02_可行性分析/` — 4 份技术可行性文档
- `03_操作指南/` — 动效搭建步骤 + 环境配置指南
- `04_Coding_Prompts/` — 8 份 AI 编码 prompt
- `05_源码参考/` — 54 个 GitHub 参考仓库（含 gradientslider、CircularProgressButton 等关键参考）
- `小程序前端UIUX优化方案.docx` — 完整 UI/UX 优化规划（13 章）
- `UIUX优化_分步实现方案.docx` — 17 步分步执行计划
- `源码仓库目录_使用指南.docx` — 54 个仓库的目录与价值说明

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
| 入口 | `app.js`：`currentDesign`、`checkoutDraft`、`aiHistoryList`、`userSession` |
| 路由配置 | `app.json`（Tab：首页 / 商城 / 购物车 / 我的） |

### 后端

| 项 | 实现 |
|---|---|
| 语言/运行时 | **Node.js ≥ 18**（`scf-yaoxing-api/package.json`） |
| 框架 | **Express 4**（`scf-yaoxing-api/app.js`） |
| 端口 | 默认 9000（SCF 兼容），本地可通过 `.env` PORT=3000 覆盖 |
| 部署形态 | `scf_bootstrap` 执行 `node app.js` |

### 数据库

| 项 | 实现 |
|---|---|
| 数据库 | **MySQL 8**（`mysql2` 连接池） |
| ORM | **无**；`services/mysqlRepo.js` 内手写 SQL |
| Schema | **仅 `sql/mall_schema.sql`**（`schema.sql` 已删除）。建表：`mysql -u root -p < sql/mall_schema.sql` |

### 第三方与集成

| 能力 | 状态 |
|---|---|
| 微信登录 | 后端 `POST /api/user/login` 已实现 + 前端 `utils/auth.js` 封装 |
| 微信支付 | **未集成**；后端 `services/payment.js` 含 Mock + `wechatpay-node-v3` 安全回退 |
| 短信登录 | 前端预留；**后端无对应路由** |
| AI 大模型 | `services/ai.js` HTTP + Mock 双路径；后端 `controllers/aiController.js` Mock 端点已实现 |
| Supabase | 根目录 `package.json` 依赖，**主流程未引用** |

---

## 2. 项目目录结构（更新后）

```text
zidingyishangping1.1.1/
├── app.js                          # 入口：globalData + onLaunch
├── app.json                        # 路由、TabBar、窗口样式
├── app.wxss                        # 全局样式
├── HANDOFF.md                      # 本文档
│
├── config/
│   ├── app-config.js               # 品牌、包型/颜色/配件、AI 费用、API 基址
│   └── goods.js                    # [离线兜底] 商城成品静态列表
│
├── utils/
│   ├── request.js                  # wx.request 封装
│   ├── auth.js                     # ★ 新增：ensureToken + refreshSession 统一登录
│   ├── price.js                    # DIY 总价 calculateTotal() + toYuan/toCents 转换
│   ├── storage.js                  # 本地存储封装
│   ├── image.js                    # 图片 URL 安全处理
│   └── supabase.js.txt             # Supabase 示例（未接入）
│
├── services/
│   └── ai.js                       # AI 配置/图案 HTTP + Mock 双路径
│
├── pages/
│   ├── home/                       # 首页：Banner、DIY 入口、热门案例、商品列表（已修复：走 /goods API）
│   ├── mall/                       # 商城 Tab：API 优先 + 静态兜底
│   ├── cart/                       # 购物车 Tab：本地为主
│   ├── profile/                    # 我的：登录态、AI 历史、社区授权
│   ├── profile-edit/               # 编辑昵称/头像
│   ├── login/                      # ★ 已修复：wechatLogin 改用 utils/auth.js
│   ├── diy/                        # ★ DIY 核心页
│   ├── goods-detail/               # ★ 已修复：API 优先 + 静态兜底
│   ├── order-confirm/              # ★ 已修复：addressText 重算
│   ├── payment/                    # 支付页（Mock + 真实 wx.requestPayment 分支）
│   ├── orders/                     # 订单列表
│   ├── community/                  # 创作者社区
│   ├── ai-config/                  # AI 配置页
│   ├── ai-pattern/                 # AI 图案页
│   └── address/list/               # 地址列表
│
└── scf-yaoxing-api/                # Node.js 后端
    ├── app.js                      # Express 启动（PORT 回退 9000）
    ├── scf_bootstrap               # SCF 启动：export PORT=9000 && node app.js
    ├── controllers/                # ★ 新增 admin + ai + auth + community + payment 控制器
    ├── services/
    │   ├── mysqlRepo.js            # 全部 SQL 与业务
    │   └── payment.js              # ★ 已加固：wechatpay-node-v3 缺失时回退 Mock
    ├── sql/
    │   └── mall_schema.sql         # ★ 唯一建库脚本（schema.sql 已删除）
    │       # price/amount 字段已加 COMMENT '单位：分'
    │       # cart 表已加 design_snapshot JSON NULL 字段
    └── scripts/e2e_flow.js
```

---

# 3. 2026-05-30 ~ 06-01 修复清单（commit `6ad3e0d`）

| Issue | 修复内容 | 涉及文件 |
|-------|---------|---------|
| A 登录去重 | `login.js` wechatLogin 改用 `utils/auth.js` 的 `ensureToken(true)` + `refreshSession()` | `pages/login/login.js` |
| B 商品详情 API | `goods-detail.js` 优先 `GET /goods/:id`，失败回退 `GOODS_LIST` | `pages/goods-detail/goods-detail.js` |
| C 价格单位文档 | `price.js` 模块级 JSDoc，声明双价格域（DIY 元 / DB 分），导出 toYuan/toCents | `utils/price.js` |
| D 支付防护 | `payment.js` buildRealPrepay 包 try/catch，wechatpay-node-v3 缺失时回退 Mock | `scf-yaoxing-api/services/payment.js` |
| E AI 端点文档 | `aiController.js` + `services/ai.js` 顶部加 JSDoc | 2 文件 |
| F 收货地址修复 | `order-confirm.js` onShow 重算 addressText，只在首次进入时加载默认地址 | `pages/order-confirm/order-confirm.js` |
| G SQL 脚本统一 | 删除 `schema.sql`，`mall_schema.sql` 加注释 + design_snapshot 列 + price/amount 字段注释 | `scf-yaoxing-api/sql/` |
| H Auth 错误日志 | `app.js` .catch 加 `console.warn` | `app.js` |
| I SCF 端口标准化 | PORT 回退 9000，`scf_bootstrap` 加 `export PORT=${PORT:-9000}` | `scf-yaoxing-api/app.js` + `scf_bootstrap` |
| — goods.js 标注 | `config/goods.js` 顶部加注释说明这是离线兜底数据 | `config/goods.js` |

---

## 4. 核心功能模块（与原始版本一致，略）

参见原版 HANDOFF.md 第 3 节。关键业务流程不变：
- 首页 → 商品列表 → DIY 定制 → 加购 → 结算 → Mock 支付
- 社区浏览 → 一键应用 DIY → 发布社区

---

## 5. 当前已知问题（更新后）

### 5.1 已完成（可本地演示）

| 模块 | 状态 |
|------|------|
| DIY 选型 + 预览 + 本地计价 | ✅ |
| 商城静态 SKU + API 优先加载 | ✅ |
| 本地购物车 / 下单 / Mock 支付 | ✅ |
| 社区案例 CRUD（本地） | ✅ |
| 后端商城 API + MySQL | ✅ |
| 登录去重（wechatLogin 共用 auth.js） | ✅ |
| 商品详情 API + 兜底 | ✅ |
| AI Mock 端点完整 | ✅ |
| 支付安全回退 | ✅ |

### 5.2 仍然未完成

| 问题 | 详情 |
|------|------|
| **前后端购物车/订单未打通** | 主流程仍走本地 storage |
| **微信支付未接入** | payment.js 有真实分支但缺凭证 |
| **AI 真实端点未接入** | 两端 Mock 均已就绪，替换 isMockMode() 即可 |
| **价格单位不统一** | DIY 元 / DB 分，已在 price.js 文档化，但未全局统一 |
| **SMS 登录未开通** | 前端预留，后端无路由 |

---

## 6. 分支与 Git 状态

```
main (当前)
├── 15119d8 Initial commit
├── f4c82a8 Backpack DIY mini-program v1.0 — full codebase snapshot
└── 6ad3e0d Fix: HADOFF.md issues (Issues A-I) ★ 当前 HEAD

uiux-optimization (已废弃，可删除)
└── 720d2b3 fix: homepage visibility (多次 commit 后回退)
```

**回退到干净状态**：
```bash
git checkout main
git branch -D uiux-optimization  # 删除废弃分支
```

---

## 7. 配置说明补充

### 小程序编译缓存问题

如果出现 `ENOENT: no such file or directory` 指向已删除的文件：
1. 关闭微信开发者工具
2. 清空 `C:\Users\huawei\AppData\Local\微信开发者工具\User Data\<profile>\Default\Cache` 和 `Code Cache`
3. 重新打开项目

### 后端启动

```bash
cd scf-yaoxing-api
npm install
mysql -u root -p < sql/mall_schema.sql
npm start  # 默认 http://127.0.0.1:9000/api（或 .env 中 PORT=3000）
```

---

## 附录：快速定位表

| 想改… | 打开 |
|--------|------|
| DIY 选项与价格 | `config/app-config.js` |
| DIY 页面逻辑 | `pages/diy/diy.js` |
| 购物车/订单 | `pages/cart/cart.js` / `pages/order-confirm/order-confirm.js` |
| API 基址 | `config/app-config.js` → `api.baseUrl` |
| 登录/Auth | `utils/auth.js` + `pages/login/login.js` |
| 价格转换 | `utils/price.js`（toYuan / toCents / calculateTotal） |
| 后端路由 | `scf-yaoxing-api/app.js` + `routes/*` |
| SQL | `scf-yaoxing-api/sql/mall_schema.sql` |
| 联调脚本 | `scf-yaoxing-api/scripts/e2e_flow.js` |
| 设计资源 | `C:\Users\huawei\Desktop\uiux设计\` |

---

*文档维护：请在架构或 API 变更后同步更新本文档。*
