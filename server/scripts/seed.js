// creates a demo patient, a demo doctor and sample readings
// for the previous month and the current month up to today.
// usage: npm run seed   (safe to run again, it resets the demo data)
const bcrypt = require('bcrypt');
const pool = require('../src/db');
const { SLOTS } = require('../src/utils/slots');

const DEMO_PATIENT = { name: 'Demo Patient', email: 'demo@sweety.com', password: 'demo1234' };
const DEMO_DOCTOR = { name: 'Dr. Demo', email: 'doctor@sweety.com', password: 'doctor1234' };

function pad(n) {
  return String(n).padStart(2, '0');
}

function toDateString(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// rough values: fasting is lower, after meals is higher
function randomValue(slot) {
  const base = slot === 'morning' ? 95 : 140;
  return base + Math.floor(Math.random() * 60) - 20;
}

async function upsertUser(user, role) {
  const hash = await bcrypt.hash(user.password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, role = EXCLUDED.role
     RETURNING id`,
    [user.name, user.email, hash, role]
  );
  return result.rows[0].id;
}

async function seed() {
  const patientId = await upsertUser(DEMO_PATIENT, 'patient');
  const doctorId = await upsertUser(DEMO_DOCTOR, 'doctor');

  await pool.query(
    'INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [doctorId, patientId]
  );

  // start fresh for the demo patient
  await pool.query('DELETE FROM readings WHERE user_id = $1', [patientId]);

  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1); // 1st of last month
  let count = 0;

  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const date = toDateString(d);
    for (const slot of SLOTS) {
      // skip some readings so not every day is full
      if (Math.random() < 0.15) continue;
      await pool.query('INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)', [
        patientId,
        date,
        slot,
        randomValue(slot),
      ]);
      count++;
    }
  }

  console.log(`Seed done: ${count} readings added.`);
  console.log(`Patient login: ${DEMO_PATIENT.email} / ${DEMO_PATIENT.password}`);
  console.log(`Doctor login:  ${DEMO_DOCTOR.email} / ${DEMO_DOCTOR.password}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
