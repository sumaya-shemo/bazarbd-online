const fs = require('fs');
const path = require('path');
const pkg = require('../package.json');

// CI/CD writes backend/.release ("APP_VERSION=1.0.0-abc123") into the bundle
function releaseVersion() {
  try {
    const txt = fs.readFileSync(path.join(__dirname, '..', '.release'), 'utf8');
    const m = txt.match(/APP_VERSION=(.+)/);
    return m ? m[1].trim() : null;
  } catch { return null; }
}

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  // APP_VERSION lets CI/CD stamp a visible version (handy for zero-downtime demos)
  version: process.env.APP_VERSION || releaseVersion() || pkg.version,
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'bazar',
    password: process.env.DB_PASSWORD || 'bazar_pass',
    database: process.env.DB_NAME || 'bazarbd',
    connectionLimit: parseInt(process.env.DB_POOL_SIZE || '10', 10),
  },
};
