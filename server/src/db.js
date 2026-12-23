const { Pool, types } = require('pg');
require('dotenv').config({ quiet: true });

// by default pg turns DATE columns into JS Date objects which shifts
// the day because of timezones. I just want the plain 'YYYY-MM-DD' string.
types.setTypeParser(1082, (value) => value);

const connectionString =
  process.env.NODE_ENV === 'test' ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;

const pool = new Pool({ connectionString });

module.exports = pool;
