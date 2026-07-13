# 曜行 — 双肩包 DIY 定制小程序

微信小程序 + 管理后台 + 云函数后端，实现双肩包的在线 AI 定制、商城下单、社区分享等功能。

## 项目结构

```
├── app.js / app.json / app.wxss     # 微信小程序入口
├── pages/                            # 小程序页面
│   ├── home/                         # 首页（Banner、品牌区、DIY入口）
│   ├── mall/                         # 商城
│   ├── diy/                          # AI 定制（核心功能）
│   ├── cart/                         # 购物车
│   ├── profile/                      # 个人中心
│   ├── community/                    # 社区（案例分享）
│   ├── goods-detail/                 # 商品详情
│   ├── login/                        # 登录
│   ├── ai-config/                    # AI 配置
│   ├── ai-pattern/                   # AI 图案生成
│   ├── order-confirm/                # 确认订单
│   ├── payment/                      # 支付
│   ├── orders/                       # 订单列表
│   └── address/list/                 # 地址管理
├── admin-frontend/                   # 管理后台（Vue 3）
├── scf-yaoxing-api/                  # 云函数后端（Node.js + Express）
├── config/                           # 商品配置数据
└── utils/                            # 工具函数
```

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | 微信小程序 |
| 管理后台 | Vue 3 + Vite |
| 后端 | Node.js + Express |
| 数据库 | MySQL |
| 支付 | 微信支付 v3 |
| AI | DeepSeek API |

## 核心功能

- **AI 背包定制** — 描述需求，AI 生成配件搭配方案
- **DIY 自定义** — 自由选择包型、颜色、配件、挂件
- **商城** — 成品浏览、加购、下单
- **社区** — 用户案例分享
- **管理后台** — 订单/商品/用户管理

## 部署

详见 `DEPLOY.md` 和 `HANDOFF.md`。
