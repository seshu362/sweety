// creates the databases (if they don't exist) and runs sql/schema.sql
// usage: npm run db:setup
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ quiet: true });

const schema = fs.readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8');

async function setup(connectionString) {
  const url = new URL(connectionString);
  const dbName = url.pathname.slice(1);

  // connect to the default "postgres" database to create ours.
  // on hosted databases (Neon, Render...) the database already exists and
  // this step may not be allowed, so if it fails we just go on.
  url.pathname = '/postgres';
  const admin = new Client({ connectionString: url.toString() });
  try {
    await admin.connect();
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (exists.rows.length === 0) {
      await admin.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Created database ${dbName}`);
    }
  } catch (err) {
    console.log(`Could not check/create database ${dbName} (${err.message}), trying to use it as is`);
  }
  await admin.end().catch(() => {});

  const client = new Client({ connectionString });
  await client.connect();
  await client.query(schema);
  await client.end();
  console.log(`Tables ready in ${dbName}`);
}

async function main() {
  try {
    await setup(process.env.DATABASE_URL);
    if (process.env.TEST_DATABASE_URL) {
      await setup(process.env.TEST_DATABASE_URL);
    }
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exit(1);
  }
}

main();
