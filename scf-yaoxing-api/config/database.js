'use strict';
require('dotenv').config();

module.exports = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'yaoxing',
  connectionLimit: Number(process.env.MYSQL_POOL || 10),
  waitForConnections: true,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
};
