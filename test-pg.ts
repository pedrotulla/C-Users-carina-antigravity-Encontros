import { Pool } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.query('SELECT NOW()')
  .then(res => console.log(res.rows))
  .catch(err => console.error(err))
  .finally(() => pool.end());
