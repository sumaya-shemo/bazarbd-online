const test = require("node:test");
const assert = require("node:assert");
const app = require("./server");

let server, base;
test.before(async () => {
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test("health returns ok", async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
});

test("version endpoint returns a version", async () => {
  const body = await (await fetch(`${base}/api/version`)).json();
  assert.ok(body.version);
});

test("products returns a list", async () => {
  const body = await (await fetch(`${base}/api/products`)).json();
  assert.ok(Array.isArray(body) && body.length > 0);
});
