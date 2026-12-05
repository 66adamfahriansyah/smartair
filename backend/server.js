import { createApp } from './app.js';
import { closeDbPool } from './config/db.js';
import { getEnvConfig } from './config/env.js';

const env = getEnvConfig();
const app = createApp({ serveStatic: true });
const server = app.listen(env.port, () => {
  console.log(`SmartAir Node API & Web berjalan di http://localhost:${env.port}`);
});

async function shutdown(signal) {
  console.log(`\nMenerima ${signal}, menutup server...`);
  server.close(async () => {
    await closeDbPool().catch(() => {});
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
