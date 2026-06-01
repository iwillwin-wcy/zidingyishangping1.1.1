'use strict';

const mysql = require('mysql2/promise');
const dbConfig = require('../config/database');

let pool;

function getPool() {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
}

async function query(sql, params) {
  const p = getPool();
  const [rows] = await p.execute(sql, params);
  return rows;
}

/** 关闭池（测试或进程退出时可选） */
async function endPool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

module.exports = { getPool, query, endPool };
