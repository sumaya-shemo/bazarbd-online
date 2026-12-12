const mysql = require('mysql2/promise');
const config = require('./config');

function createPool() {
  return mysql.createPool({
    ...config.db,
    waitForConnections: true,
    queueLimit: 0,
    decimalNumbers: true,
  });
}

module.exports = { createPool };
