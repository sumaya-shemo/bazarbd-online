const { createApp } = require('./app');
const { createPool } = require('./db');
const config = require('./config');

const pool = createPool();
const app = createApp(pool);

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`BazarBD backend v${config.version} listening on :${config.port}`);
});

// Graceful shutdown: lets in-flight requests finish during deployments / scale-in
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
