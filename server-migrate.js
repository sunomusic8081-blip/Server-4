const fs = require('node:fs/promises');
const path = require('node:path');
const { pool } = require('./server-db');
async function migrate() {
  await pool.query(`CREATE TABLE IF NOT EXISTS mf_schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  const files = (await fs.readdir(__dirname))
    .filter(name => /^migration-\d{3}\.sql$/.test(name))
    .sort((a,b) => a.localeCompare(b));
  for (const name of files) {
    const existing = await pool.query('SELECT name FROM mf_schema_migrations WHERE name=$1', [name]);
    if (existing.rowCount) {
      console.log(`[migration] ${name} já aplicada; ignorando.`);
      continue;
    }
    const sql = await fs.readFile(path.join(__dirname, name), 'utf8');
    await pool.query(sql);
    await pool.query('INSERT INTO mf_schema_migrations(name) VALUES($1) ON CONFLICT(name) DO NOTHING', [name]);
    console.log(`[migration] ${name} aplicada.`);
  }
}
module.exports = { migrate };
