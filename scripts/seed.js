import { openDb } from '../src/db.js';
import { config } from '../src/config.js';

const db = openDb(config.dbPath, { seed: true });
const users = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
const matches = db.prepare('SELECT COUNT(*) AS n FROM matches').get().n;
db.close();
console.log(`DB ready at ${config.dbPath} (users: ${users}, matches: ${matches})`);
