import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set for this script');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  console.log('Connecting to the database...');
  const client = await pool.connect();
  console.log('Connected.');

  try {
    console.log('Altering table organizations...');
    await client.query('ALTER TABLE organizations ADD COLUMN type TEXT;');
    console.log('Table altered successfully.');
  } catch (err) {
    console.error('Error altering table:', err);
  } finally {
    client.release();
    pool.end();
    console.log('Connection closed.');
    process.exit(0);
  }
}

main();
