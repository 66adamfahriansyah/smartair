import { checkDatabaseHealth, closeDbPool } from '../backend/config/db.js';

async function main() {
  const health = await checkDatabaseHealth();
  console.log(JSON.stringify(health, null, 2));
  await closeDbPool();
  process.exit(health.connected ? 0 : 1);
}

main().catch(async (err) => {
  console.error('Gagal menguji koneksi database:', err.message);
  await closeDbPool();
  process.exit(1);
});
