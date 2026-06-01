# 曜行 YAOXING 部署文档

## 快速开始（本地开发）

```bash
cd scf-yaoxing-api
npm install
# 初始化数据库
mysql -u root -e "CREATE DATABASE IF NOT EXISTS yaoxing CHARACTER SET utf8mb4"
mysql -u root yaoxing < sql/mall_schema.sql
# 启动服务
npm start  # http://127.0.0.1:3000/api
```

## 方式一：内网穿透测试（推荐开发阶段使用）

适用场景：小程序开发调试，需要 HTTPS 公网域名访问本地后端。

### 1. 安装 ngrok
```bash
winget install Ngrok.Ngrok
```

### 2. 启动隧道
```bash
ngrok http 3000
```
会输出类似 `https://xxxx.ngrok-free.app` 的公网地址。

### 3. 更新前端配置
修改 `config/app-config.js` 中 `api.baseUrl`：
```js
api: {
  baseUrl: "https://xxxx.ngrok-free.app/api",  // 替换为 ngrok 实际地址
}
```

### 4. 配置小程序合法域名
登录 [微信公众平台](https://mp.weixin.qq.com) → 开发管理 → 服务器域名 → request 合法域名：
- 添加 `https://xxxx.ngrok-free.app`

---

## 方式二：腾讯云 SCF（Serverless）

适用场景：生产环境，按量付费，免运维。

### 1. 项目结构已适配
- `scf_bootstrap` 启动脚本已存在
- 函数类型：**Web 函数**
- 监听端口：`process.env.PORT || 3000`

### 2. 打包上传
```bash
cd scf-yaoxing-api
zip -r ../yaoxing-api.zip . -x "node_modules/*" ".git/*"
```
在 SCF 控制台上传 zip，配置环境变量（见下方）。

### 3. 配置 API 网关
- 路径：`/api/*`
- 开启 CORS
- 绑定自定义域名 + SSL 证书

### 4. 数据库
- 推荐：腾讯云 CDB MySQL 8.0
- 将内网 IP 填入 `MYSQL_HOST` 环境变量
- 确保 SCF 与 CDB 在同一 VPC

---

## 方式三：自建服务器

```bash
# 1. 安装 Node.js 18+
# 2. 安装 MySQL 8.0
# 3. 克隆项目并安装依赖
cd scf-yaoxing-api && npm install --production

# 4. 配置 Nginx 反向代理
server {
    listen 443 ssl;
    server_name api.yaoxing.com;
    ssl_certificate /etc/ssl/yaoxing.crt;
    ssl_certificate_key /etc/ssl/yaoxing.key;
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# 5. 用 PM2 守护进程
pm2 start app.js --name yaoxing-api
```

---

## 环境变量说明

在 `.env` 或云函数/服务器环境变量中配置：

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `PORT` | 否 | 3000 | HTTP 端口 |
| `MYSQL_HOST` | 是 | 127.0.0.1 | 数据库地址 |
| `MYSQL_PORT` | 否 | 3306 | 数据库端口 |
| `MYSQL_USER` | 是 | root | 数据库用户 |
| `MYSQL_PASSWORD` | 是 | — | 数据库密码 |
| `MYSQL_DATABASE` | 否 | yaoxing | 数据库名 |
| `MYSQL_POOL` | 否 | 10 | 连接池大小 |
| `TOKEN_SECRET` | 是 | — | HMAC Token 密钥，生产换强随机字符串 |
| `WX_APPID` | 是 | — | 微信小程序 AppID |
| `WX_APPSECRET` | 是 | — | 微信小程序 AppSecret |
| `CORS_ORIGINS` | 否 | — | 额外 CORS 域名，逗号分隔 |

### 微信支付环境变量（可选，不配则走 Mock）

| 变量 | 说明 |
|------|------|
| `WXPAY_MCHID` | 微信商户号 |
| `WXPAY_API_V3_KEY` | APIv3 密钥（32位） |
| `WXPAY_SERIAL_NO` | 商户证书序列号 |
| `WXPAY_PRIVATE_KEY_PATH` | 商户私钥文件路径（pem） |
| `WXPAY_NOTIFY_URL` | 支付回调 URL（必须 HTTPS 公网可达） |

---

## 部署后验证

```bash
# 替换为实际地址
node scripts/e2e_flow.js http://your-domain.com/api
```

无论采用哪种部署方式，确保：
1. `curl https://your-domain.com/api/health` 返回 `{"code":0,"msg":"ok","data":{"ok":true,...}}`
2. 小程序管理后台已将域名加入 request 合法域名
3. 微信支付回调 URL 已在商户平台配置
