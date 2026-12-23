// helper functions for dates.
// I keep dates as 'YYYY-MM-DD' strings everywhere so timezones don't mess things up.

function pad(num) {
  return String(num).padStart(2, '0');
}

function isValidDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  // this catches things like 2026-02-30
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

// today's date on the server (local time)
function getToday() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isFutureDate(dateStr) {
  // string compare works because the format is YYYY-MM-DD
  return dateStr > getToday();
}

function lastDayOfMonth(year, month) {
  // day 0 of the next month = last day of this month
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getDailyRange(dateStr) {
  return { from: dateStr, to: dateStr };
}

function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-');
  return { from: `${year}-${month}-01`, to: dateStr };
}

function getPreviousMonthRange(dateStr) {
  let [year, month] = dateStr.split('-').map(Number);
  month = month - 1;
  if (month === 0) {
    month = 12;
    year = year - 1;
  }
  const lastDay = lastDayOfMonth(year, month);
  return {
    from: `${year}-${pad(month)}-01`,
    to: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
}

module.exports = {
  isValidDate,
  getToday,
  isFutureDate,
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
};
