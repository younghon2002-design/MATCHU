import { config, validateProductionConfig } from './config.js';
import { openDb } from './db.js';
import { createApp } from './app.js';

validateProductionConfig();
const db = openDb(config.dbPath, { seed: true });
const { app } = createApp(db);

const server = app.listen(config.port, config.host, () => {
  console.log(`MatchU server listening on http://${config.host}:${config.port}`);
  console.log(`Swagger UI available at http://localhost:${config.port}/api-docs`);
});

function shutdown() {
  console.log('Shutting down MatchU server...');
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
