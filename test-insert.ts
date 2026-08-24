import { getDb } from './src/server/db/database';
import { randomUUID } from 'crypto';
async function run() {
  try {
    const db = await getDb();
    const id = randomUUID();
    console.log("DB", db);
    await db.run(
      `INSERT INTO participants (id, full_name, phone, email, city, ticket_number, ticket_code) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, "Test User", "11999999999", "test2@example.com", "City", "9999", "EVT-TEST99"]
    );
    console.log("Success");
  } catch (e) {
    console.error("DB Error:", e);
  }
}
run();
