const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validateReading, duplicateSlotMessage, MAX_READINGS_MESSAGE } = require('../utils/validate');
const { isValidDate } = require('../utils/dates');
const { clearUserReports } = require('../cache');

const router = express.Router();

// only patients have readings
router.use(requireAuth, requireRole('patient'));

// checks "max 4 per day" and "one per slot" using the readings already saved.
// excludeId is used when editing so the reading doesn't clash with itself.
async function checkDayRules(userId, date, slot, excludeId) {
  const result = await pool.query(
    'SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
    [userId, date, excludeId || 0]
  );
  const sameDay = result.rows;

  // check the max first. there are only 4 slots so a 5th reading would
  // always also be a duplicate slot, and this message is clearer.
  if (sameDay.length >= 4) {
    return MAX_READINGS_MESSAGE;
  }
  if (sameDay.some((r) => r.slot === slot)) {
    return duplicateSlotMessage(slot);
  }
  return null;
}

// GET /api/readings?page=1&limit=20&date=2026-10-15
router.get('/', async (req, res) => {
  let page = parseInt(req.query.page) || 1;
  let limit = parseInt(req.query.limit) || 20;
  if (page < 1) page = 1;
  if (limit < 1) limit = 1;
  if (limit > 100) limit = 100;
  const offset = (page - 1) * limit;

  const params = [req.user.id];
  let where = 'user_id = $1';
  if (req.query.date) {
    if (!isValidDate(req.query.date)) {
      return res.status(400).json({ error: 'Please select a valid date.' });
    }
    params.push(req.query.date);
    where += ' AND reading_date = $2';
  }

  try {
    const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM readings WHERE ${where}`, params);
    const total = countResult.rows[0].total;

    const result = await pool.query(
      `SELECT id, reading_date, slot, value
       FROM readings
       WHERE ${where}
       ORDER BY reading_date DESC,
                array_position(ARRAY['morning','after_breakfast','after_lunch','after_dinner']::varchar[], slot)
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    res.json({
      readings: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load readings.' });
  }
});

// POST /api/readings
router.post('/', async (req, res) => {
  const error = validateReading(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { slot, reading_date } = req.body;
  const value = Number(req.body.value);

  try {
    const ruleError = await checkDayRules(req.user.id, reading_date, slot);
    if (ruleError) {
      return res.status(400).json({ error: ruleError });
    }

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date, slot, value`,
      [req.user.id, reading_date, slot, value]
    );

    await clearUserReports(req.user.id);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    // 23505 = unique violation (two requests at the same time)
    if (err.code === '23505') {
      return res.status(400).json({ error: duplicateSlotMessage(slot) });
    }
    console.error(err);
    res.status(500).json({ error: 'Could not save the reading.' });
  }
});

// PUT /api/readings/:id
router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (!id) {
    return res.status(404).json({ error: 'Reading not found.' });
  }

  const error = validateReading(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { slot, reading_date } = req.body;
  const value = Number(req.body.value);

  try {
    // make sure this reading belongs to the logged in user
    const found = await pool.query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (found.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const ruleError = await checkDayRules(req.user.id, reading_date, slot, id);
    if (ruleError) {
      return res.status(400).json({ error: ruleError });
    }

    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date, slot, value`,
      [reading_date, slot, value, id, req.user.id]
    );

    await clearUserReports(req.user.id);
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: duplicateSlotMessage(slot) });
    }
    console.error(err);
    res.status(500).json({ error: 'Could not update the reading.' });
  }
});

// DELETE /api/readings/:id
router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (!id) {
    return res.status(404).json({ error: 'Reading not found.' });
  }

  try {
    const result = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id', [
      id,
      req.user.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    await clearUserReports(req.user.id);
    res.json({ message: 'Reading deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete the reading.' });
  }
});

module.exports = router;
