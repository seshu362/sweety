const pool = require('../db');
const { getCache, setCache } = require('../cache');
const { sortReadings } = require('../utils/slots');
const { getDailyRange, getMonthToDateRange, getPreviousMonthRange } = require('../utils/dates');

const REPORT_TYPES = ['daily', 'month-to-date', 'monthly'];

function getRange(type, date) {
  if (type === 'daily') return getDailyRange(date);
  if (type === 'month-to-date') return getMonthToDateRange(date);
  return getPreviousMonthRange(date);
}

// builds a report for one user. used by patients and doctors.
async function getReport(userId, type, date) {
  const cacheKey = `report:${userId}:${type}:${date}`;
  const cached = await getCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const { from, to } = getRange(type, date);

  const statsResult = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MAX(value) AS highest,
            MIN(value) AS lowest,
            ROUND(AVG(value)::numeric, 1)::float AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );

  const readingsResult = await pool.query(
    `SELECT id, reading_date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );

  const stats = statsResult.rows[0];
  const report = {
    type,
    from,
    to,
    count: stats.count,
    highest: stats.highest,
    lowest: stats.lowest,
    average: stats.average,
    readings: sortReadings(readingsResult.rows),
  };

  await setCache(cacheKey, report);
  return { ...report, cached: false };
}

module.exports = { getReport, REPORT_TYPES };
