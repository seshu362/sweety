const { Queue, Worker } = require('bullmq');
const pool = require('../db');
const { getToday } = require('../utils/dates');

// finds patients with less than 4 readings on the given date
// and writes a reminder line to the reminder_logs table.
async function runReminder(date) {
  const result = await pool.query(
    `SELECT u.id, u.name, COUNT(r.id)::int AS count
     FROM users u
     LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
     WHERE u.role = 'patient'
     GROUP BY u.id, u.name
     HAVING COUNT(r.id) < 4`,
    [date]
  );

  for (const user of result.rows) {
    const missing = 4 - user.count;
    const message = `Hi ${user.name}, you have ${user.count} of 4 readings for ${date}. Please add ${missing} more.`;
    await pool.query(
      'INSERT INTO reminder_logs (user_id, reminder_date, readings_count, message) VALUES ($1, $2, $3, $4)',
      [user.id, date, user.count, message]
    );
    console.log('[reminder]', message);
  }

  return result.rows.length;
}

// sets up a BullMQ job that runs every day at 8 PM
async function startReminderJob() {
  if (!process.env.REDIS_URL || process.env.NODE_ENV === 'test') {
    return;
  }

  // bullmq needs maxRetriesPerRequest: null
  const connection = { url: process.env.REDIS_URL, maxRetriesPerRequest: null };

  try {
    const queue = new Queue('reminders', { connection });
    queue.on('error', () => {}); // errors are already logged by the cache module

    await queue.upsertJobScheduler('daily-reminder', { pattern: '0 20 * * *' }, { name: 'daily-reminder' });

    const worker = new Worker(
      'reminders',
      async () => {
        const count = await runReminder(getToday());
        return { remindersSent: count };
      },
      { connection }
    );
    worker.on('error', () => {});
    worker.on('completed', (job, result) => {
      console.log(`[reminder] job done, ${result.remindersSent} reminders logged`);
    });

    console.log('Daily reminder job scheduled (every day at 20:00)');
  } catch (err) {
    console.log('Could not start reminder job:', err.message);
  }
}

module.exports = { runReminder, startReminderJob };
