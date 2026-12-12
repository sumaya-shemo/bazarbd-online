const fs = require("fs");
const path = require("path");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

// VERSION is written by the CI/CD pipeline (git SHA). Falls back to package.json.
function readVersion() {
  try {
    return fs.readFileSync(path.join(__dirname, "VERSION"), "utf8").trim();
  } catch {
    return require("./package.json").version;
  }
}
const VERSION = readVersion();

// Database is optional locally; on AWS the env vars come from SSM Parameter Store.
let pool = null;
const fallbackProducts = [
  { id: 1, name: "Panjabi", price: 1800 },
  { id: 2, name: "Saree", price: 3200 },
  { id: 3, name: "Sandals", price: 950 },
];

async function initDb() {
  if (!process.env.DB_HOST) return;
  const mysql = require("mysql2/promise");
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 10,
  });
  await pool.query(
    "CREATE TABLE IF NOT EXISTS products (id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(100), price INT)"
  );
  const [rows] = await pool.query("SELECT COUNT(*) AS c FROM products");
  if (rows[0].c === 0) {
    await pool.query("INSERT INTO products (name, price) VALUES ?", [
      fallbackProducts.map((p) => [p.name, p.price]),
    ]);
  }
}

app.use(express.static(path.join(__dirname, "public")));

// ALB health check: shallow on purpose, so a DB blip does not kill every instance.
app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));

app.get("/api/version", (_req, res) =>
  res.json({ version: VERSION, host: require("os").hostname() })
);

app.get("/api/products", async (_req, res) => {
  try {
    if (!pool) return res.json(fallbackProducts);
    const [rows] = await pool.query("SELECT id, name, price FROM products");
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "database unavailable" });
  }
});

// CPU burner used for load testing the scaling policy (Task 5). Disable in real prod.
app.get("/api/burn", (_req, res) => {
  const end = Date.now() + 200;
  while (Date.now() < end) Math.sqrt(Math.random());
  res.json({ burned: true });
});

if (require.main === module) {
  initDb()
    .catch((e) => console.error("DB init failed:", e.message))
    .finally(() => app.listen(PORT, () => console.log(`BazarBD ${VERSION} on ${PORT}`)));
}

module.exports = app;
