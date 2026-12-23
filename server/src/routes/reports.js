const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { getReport, REPORT_TYPES } = require('../services/reportService');
const { isValidDate, getToday } = require('../utils/dates');

const router = express.Router();

router.use(requireAuth, requireRole('patient'));

// GET /api/reports/daily?date=2026-10-15
// GET /api/reports/month-to-date?date=2026-10-15
// GET /api/reports/monthly?date=2026-10-15  (gives the previous month)
router.get('/:type', async (req, res) => {
  const type = req.params.type;
  const date = req.query.date || getToday();

  if (!REPORT_TYPES.includes(type)) {
    return res.status(404).json({ error: 'Unknown report type.' });
  }
  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'Please select a valid date.' });
  }

  try {
    const report = await getReport(req.user.id, type, date);
    res.json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load the report.' });
  }
});

module.exports = router;
