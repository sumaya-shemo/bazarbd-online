const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config');

/**
 * App factory. The DB pool is injected so tests can pass a fake one.
 */
function createApp(pool) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const hostname = require('os').hostname();

  // On AWS the ALB talks straight to this app, so it also serves the shop UI
  // (CodeDeploy copies frontend/index.html into ./public). Locally Nginx does it.
  const publicDir = path.join(__dirname, '..', 'public');
  if (fs.existsSync(publicDir)) app.use(express.static(publicDir));

  // CPU burner for the Auto Scaling load test. Off unless ENABLE_BURN=true.
  if (process.env.ENABLE_BURN === 'true') {
    app.get('/api/burn', (_req, res) => {
      const end = Date.now() + 200;
      while (Date.now() < end) Math.sqrt(Math.random());
      res.json({ burned: true, instance: hostname });
    });
  }

  // Liveness: no DB call. Use this for the ALB / Target Group health check.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', version: config.version, instance: hostname });
  });

  // Readiness: checks the database too.
  app.get('/health/db', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', db: 'up' });
    } catch (err) {
      res.status(503).json({ status: 'error', db: 'down' });
    }
  });

  app.get('/api/version', (_req, res) => {
    res.json({ app: 'BazarBD Online', version: config.version, instance: hostname });
  });

  app.get('/api/categories', async (_req, res, next) => {
    try {
      const [rows] = await pool.query('SELECT id, name FROM categories ORDER BY name');
      res.json(rows);
    } catch (e) { next(e); }
  });

  app.get('/api/products', async (req, res, next) => {
    try {
      const { category, q } = req.query;
      const where = [];
      const params = [];
      if (category) { where.push('c.name = ?'); params.push(category); }
      if (q) { where.push('p.name LIKE ?'); params.push(`%${q}%`); }
      const sql = `
        SELECT p.id, p.name, p.description, p.price, p.stock, c.name AS category
        FROM products p JOIN categories c ON c.id = p.category_id
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY p.id`;
      const [rows] = await pool.query(sql, params);
      res.json(rows);
    } catch (e) { next(e); }
  });

  app.get('/api/products/:id', async (req, res, next) => {
    try {
      const [rows] = await pool.query(
        `SELECT p.id, p.name, p.description, p.price, p.stock, c.name AS category
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`,
        [req.params.id]
      );
      if (!rows.length) return res.status(404).json({ error: 'Product not found' });
      res.json(rows[0]);
    } catch (e) { next(e); }
  });

  // Body: { "customer_id": 1, "items": [ { "product_id": 1, "quantity": 2 } ] }
  app.post('/api/orders', async (req, res, next) => {
    const { customer_id, items } = req.body || {};
    if (!Number.isInteger(customer_id) || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'customer_id and a non-empty items array are required' });
    }
    for (const it of items) {
      if (!Number.isInteger(it.product_id) || !Number.isInteger(it.quantity) || it.quantity < 1) {
        return res.status(400).json({ error: 'each item needs integer product_id and quantity >= 1' });
      }
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      let total = 0;
      const priced = [];
      for (const it of items) {
        // Lock the row so concurrent flash-sale orders cannot oversell stock
        const [rows] = await conn.query(
          'SELECT price, stock FROM products WHERE id = ? FOR UPDATE', [it.product_id]);
        if (!rows.length) throw Object.assign(new Error(`Product ${it.product_id} not found`), { status: 404 });
        if (rows[0].stock < it.quantity) {
          throw Object.assign(new Error(`Insufficient stock for product ${it.product_id}`), { status: 409 });
        }
        total += rows[0].price * it.quantity;
        priced.push({ ...it, price: rows[0].price });
      }
      const [orderRes] = await conn.query(
        'INSERT INTO orders (customer_id, total, status) VALUES (?, ?, ?)',
        [customer_id, total, 'PLACED']);
      for (const it of priced) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [orderRes.insertId, it.product_id, it.quantity, it.price]);
        await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [it.quantity, it.product_id]);
      }
      await conn.commit();
      res.status(201).json({ order_id: orderRes.insertId, total, status: 'PLACED' });
    } catch (e) {
      await conn.rollback();
      next(e);
    } finally {
      conn.release();
    }
  });

  app.get('/api/orders/:id', async (req, res, next) => {
    try {
      const [orders] = await pool.query(
        'SELECT id, customer_id, total, status, created_at FROM orders WHERE id = ?', [req.params.id]);
      if (!orders.length) return res.status(404).json({ error: 'Order not found' });
      const [items] = await pool.query(
        `SELECT oi.product_id, p.name, oi.quantity, oi.unit_price
         FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`,
        [req.params.id]);
      res.json({ ...orders[0], items });
    } catch (e) { next(e); }
  });

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
  });

  return app;
}

module.exports = { createApp };
