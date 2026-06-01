-- =============================================================
-- [已废弃] 此文件不再维护，请使用 mall_schema.sql
-- 该精简脚本缺少 users / addresses 等表，运行时代码依赖
-- mall_schema.sql 中的完整结构，按此脚本建库将导致运行时错误。
-- 最后更新: 2026-05-27
-- =============================================================

-- 曜行背包商城 · MySQL 8.0+ 示例库表（可选：配置 MYSQL_* 环境变量后使用）
CREATE TABLE IF NOT EXISTS categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS goods (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(128) NOT NULL,
  price INT NOT NULL COMMENT '分',
  cover VARCHAR(512) NOT NULL DEFAULT '',
  category_id INT NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  summary VARCHAR(255) NOT NULL DEFAULT '',
  detail_html MEDIUMTEXT,
  KEY idx_category (category_id)
);

CREATE TABLE IF NOT EXISTS cart (
  openid VARCHAR(64) NOT NULL,
  goods_id INT NOT NULL,
  quantity INT NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (openid, goods_id),
  KEY idx_openid (openid)
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(48) PRIMARY KEY,
  openid VARCHAR(64) NOT NULL,
  amount INT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL,
  KEY idx_openid (openid)
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id VARCHAR(48) NOT NULL,
  goods_id INT NOT NULL,
  name VARCHAR(128) NOT NULL,
  price INT NOT NULL,
  quantity INT NOT NULL,
  cover VARCHAR(512) NOT NULL DEFAULT '',
  KEY idx_order (order_id)
);
