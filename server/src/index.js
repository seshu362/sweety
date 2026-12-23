const app = require('./app');
const { startReminderJob } = require('./jobs/reminderJob');

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env first.');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`Sweety API running on http://localhost:${PORT}`);
  startReminderJob();
});
