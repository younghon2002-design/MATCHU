import { existsSync, rmSync } from 'node:fs';
import { config } from '../src/config.js';
import { openDb } from '../src/db.js';

for (const suffix of ['', '-wal', '-shm']) {
  const target = `${config.dbPath}${suffix}`;
  if (existsSync(target)) {
    rmSync(target, { force: true });
  }
}

const db = openDb(config.dbPath, { seed: true });
const users = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
const matches = db.prepare('SELECT COUNT(*) AS n FROM matches').get().n;
db.close();
console.log(`DB reset complete at ${config.dbPath} (users: ${users}, matches: ${matches})`);
