'use strict';

const mysqlRepo = require('./mysqlRepo');

module.exports = {
  getRepo() {
    return mysqlRepo;
  },
  getMode() {
    return 'mysql';
  }
};
