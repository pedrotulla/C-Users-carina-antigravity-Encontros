const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgres://postgres:postgres@localhost:5432/postgres' });
pool.query('SELECT 1; SELECT 2;').then(console.log).catch(console.error);
