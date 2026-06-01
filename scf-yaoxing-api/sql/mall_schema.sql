-- =============================================================
-- 曜行 YAOXING 背包商城 · 权威数据库初始化脚本
-- 这是唯一的建库脚本（schema.sql 已删除，不再维护）
-- 适用: MySQL 8.0+
-- 用法: mysql -u root -p < mall_schema.sql
-- =============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS yaoxing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE yaoxing;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  openid VARCHAR(64) NOT NULL,
  nick_name VARCHAR(50) NOT NULL DEFAULT '',
  avatar_url VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_openid (openid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS goods (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  price INT NOT NULL COMMENT '价格（单位：分）',
  cover VARCHAR(500) NOT NULL DEFAULT '',
  category_id INT UNSIGNED NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  summary VARCHAR(500) NOT NULL DEFAULT '',
  detail_html MEDIUMTEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_goods_category_id (category_id),
  CONSTRAINT fk_goods_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cart (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  openid VARCHAR(64) NOT NULL,
  goods_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL,
  design_snapshot JSON NULL COMMENT 'DIY定制快照（仅DIY商品）',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_cart_openid_goods_id (openid, goods_id),
  KEY idx_cart_openid (openid),
  CONSTRAINT fk_cart_goods FOREIGN KEY (goods_id) REFERENCES goods(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(40) NOT NULL,
  openid VARCHAR(64) NOT NULL,
  amount INT NOT NULL COMMENT '订单金额（单位：分）',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  address_id BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_orders_openid_created_at (openid, created_at),
  KEY idx_orders_address_id (address_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id VARCHAR(40) NOT NULL,
  goods_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  price INT NOT NULL COMMENT '快照单价（单位：分）',
  quantity INT NOT NULL,
  cover VARCHAR(500) NOT NULL DEFAULT '',
  PRIMARY KEY (id),
  KEY idx_order_items_order_id (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_goods FOREIGN KEY (goods_id) REFERENCES goods(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS addresses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  openid VARCHAR(64) NOT NULL,
  receiver VARCHAR(50) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  province VARCHAR(50) NOT NULL,
  city VARCHAR(50) NOT NULL,
  district VARCHAR(50) NOT NULL,
  detail VARCHAR(255) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_addresses_openid (openid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO categories (id, name) VALUES
  (1, '双肩背包'),
  (2, '旅行包'),
  (3, '配件')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO goods (id, name, price, cover, category_id, stock, summary, detail_html) VALUES
  (101, '曜行城市通勤双肩包', 29900, 'https://dummyimage.com/400x400/eee/999.png&text=YaoXing+101', 1, 200, '轻量耐磨，18L 主仓 + 电脑隔层', '<p>曜行系列城市通勤款，适合日常通勤与短途出行。</p>'),
  (102, '曜行户外登山包 28L', 45900, 'https://dummyimage.com/400x400/eee/999.png&text=YaoXing+102', 1, 80, '透气背负系统，防泼水面料', '<p>户外徒步与周末露营的均衡容量选择。</p>'),
  (201, '曜行可扩容旅行袋', 38900, 'https://dummyimage.com/400x400/eee/999.png&text=YaoXing+201', 2, 120, '可登机尺寸，扩容层 + 鞋仓', '<p>差旅一箱一袋，扩容层应对返程购物。</p>'),
  (301, '曜行模块化收纳三件套', 9900, 'https://dummyimage.com/400x400/eee/999.png&text=YaoXing+301', 3, 300, '网面可视，适配多数主仓', '<p>三件套组合，分类收纳更清晰。</p>')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  price = VALUES(price),
  cover = VALUES(cover),
  category_id = VALUES(category_id),
  stock = VALUES(stock),
  summary = VALUES(summary),
  detail_html = VALUES(detail_html);

SET FOREIGN_KEY_CHECKS = 1;
