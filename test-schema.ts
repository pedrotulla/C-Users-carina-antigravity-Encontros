import { getDb } from './src/server/db/database';
async function run() {
  const db = await getDb();
  const info = await db.all("PRAGMA table_info(participants);");
  console.log(info);
}
run();
