// runs the reminder check once right now (without waiting for 8 PM)
// usage: npm run reminder  or  npm run reminder -- 2026-10-15
const pool = require('../src/db');
const { runReminder } = require('../src/jobs/reminderJob');
const { getToday } = require('../src/utils/dates');

const date = process.argv[2] || getToday();

runReminder(date)
  .then((count) => console.log(`${count} reminders logged for ${date}`))
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
