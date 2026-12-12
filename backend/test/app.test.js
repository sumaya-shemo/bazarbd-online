const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

// Minimal fake pool so tests need no database
const fakePool = {
  async query(sql) {
    if (/SELECT 1/.test(sql)) return [[{ 1: 1 }]];
    if (/FROM categories/.test(sql)) return [[{ id: 1, name: 'Fashion' }]];
    if (/WHERE p.id = \?/.test(sql)) return [[]];
    if (/FROM products/.test(sql)) {
      return [[{ id: 1, name: 'Cotton Panjabi', price: 1850, stock: 10, category: 'Fashion' }]];
    }
    return [[]];
  },
};

async function withServer(fn) {
  const server = createApp(fakePool).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await fn(base); } finally { server.close(); }
}

test('GET /health returns ok', async () => {
  await withServer(async (base) => {
    const r = await fetch(`${base}/health`);
    assert.strictEqual(r.status, 200);
    assert.strictEqual((await r.json()).status, 'ok');
  });
});

test('GET /api/version returns a version', async () => {
  await withServer(async (base) => {
    const body = await (await fetch(`${base}/api/version`)).json();
    assert.ok(body.version);
  });
});

test('GET /api/products returns a list', async () => {
  await withServer(async (base) => {
    const body = await (await fetch(`${base}/api/products`)).json();
    assert.strictEqual(body[0].name, 'Cotton Panjabi');
  });
});

test('GET /api/products/:id gives 404 when missing', async () => {
  await withServer(async (base) => {
    const r = await fetch(`${base}/api/products/999`);
    assert.strictEqual(r.status, 404);
  });
});

test('POST /api/orders validates input', async () => {
  await withServer(async (base) => {
    const r = await fetch(`${base}/api/orders`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    });
    assert.strictEqual(r.status, 400);
  });
});
