const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { getReport, REPORT_TYPES } = require('../services/reportService');
const { isValidDate, getToday } = require('../utils/dates');

const router = express.Router();

router.use(requireAuth, requireRole('doctor'));

// GET /api/doctor/patients - patients assigned to me
router.get('/patients', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
       WHERE dp.doctor_id = $1
       ORDER BY u.name`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load patients.' });
  }
});

// POST /api/doctor/patients  { email } - assign a patient by email
router.post('/patients', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ error: 'Please enter the patient email.' });
  }

  try {
    const result = await pool.query("SELECT id, name, email FROM users WHERE email = $1 AND role = 'patient'", [
      email,
    ]);
    const patient = result.rows[0];
    if (!patient) {
      return res.status(404).json({ error: 'No patient found with this email.' });
    }

    await pool.query(
      'INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.user.id, patient.id]
    );
    res.status(201).json(patient);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not add the patient.' });
  }
});

// DELETE /api/doctor/patients/:patientId
router.delete('/patients/:patientId', async (req, res) => {
  try {
    await pool.query('DELETE FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2', [
      req.user.id,
      parseInt(req.params.patientId) || 0,
    ]);
    res.json({ message: 'Patient removed.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not remove the patient.' });
  }
});

// GET /api/doctor/patients/:patientId/reports/:type?date=
router.get('/patients/:patientId/reports/:type', async (req, res) => {
  const patientId = parseInt(req.params.patientId) || 0;
  const type = req.params.type;
  const date = req.query.date || getToday();

  if (!REPORT_TYPES.includes(type)) {
    return res.status(404).json({ error: 'Unknown report type.' });
  }
  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'Please select a valid date.' });
  }

  try {
    // the doctor can only see patients assigned to them
    const link = await pool.query('SELECT 1 FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2', [
      req.user.id,
      patientId,
    ]);
    if (link.rows.length === 0) {
      return res.status(403).json({ error: 'This patient is not assigned to you.' });
    }

    const report = await getReport(patientId, type, date);
    res.json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load the report.' });
  }
});

module.exports = router;
