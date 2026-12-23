// API tests. These use the TEST_DATABASE_URL database, which is emptied first.
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

const DATE = '2026-10-15';
let tokenA; // patient A
let tokenB; // patient B
let doctorToken;

async function register(name, email, role = 'patient') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123', role });
  return res.body.token;
}

function addReading(token, body) {
  return request(app).post('/api/readings').set('Authorization', `Bearer ${token}`).send(body);
}

beforeAll(async () => {
  await pool.query('TRUNCATE reminder_logs, doctor_patients, readings, users RESTART IDENTITY CASCADE');
  tokenA = await register('Alice', 'alice@test.com');
  tokenB = await register('Bob', 'bob@test.com');
  doctorToken = await register('Dr. House', 'house@test.com', 'doctor');
});

afterAll(async () => {
  await pool.end();
});

describe('auth', () => {
  test('cannot register the same email twice', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice 2', email: 'alice@test.com', password: 'secret123' });
    expect(res.status).toBe(409);
  });

  test('password is stored hashed', async () => {
    const result = await pool.query("SELECT password_hash FROM users WHERE email = 'alice@test.com'");
    expect(result.rows[0].password_hash).not.toBe('secret123');
    expect(result.rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('wrong password is rejected', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'alice@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password.');
  });

  test('readings need a token', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });
});

describe('readings', () => {
  test('add 4 readings for a day', async () => {
    const values = { morning: 90, after_breakfast: 150, after_lunch: 140, after_dinner: 165 };
    for (const slot of Object.keys(values)) {
      const res = await addReading(tokenA, { value: values[slot], slot, reading_date: DATE });
      expect(res.status).toBe(201);
    }
  });

  test('5th reading on the same day is rejected', async () => {
    const res = await addReading(tokenA, { value: 100, slot: 'after_lunch', reading_date: DATE });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });

  test('same slot twice is rejected', async () => {
    await addReading(tokenA, { value: 100, slot: 'after_lunch', reading_date: '2026-10-10' });
    const res = await addReading(tokenA, { value: 110, slot: 'after_lunch', reading_date: '2026-10-10' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You already have an After lunch reading for this date.');
  });

  test('validation errors come back from the API', async () => {
    const res = await addReading(tokenA, { value: 700, slot: 'morning', reading_date: '2026-10-11' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('edit and delete a reading', async () => {
    const created = await addReading(tokenA, { value: 100, slot: 'morning', reading_date: '2026-10-12' });
    const id = created.body.id;

    const edited = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: 111, slot: 'morning', reading_date: '2026-10-12' });
    expect(edited.status).toBe(200);
    expect(edited.body.value).toBe(111);

    const deleted = await request(app).delete(`/api/readings/${id}`).set('Authorization', `Bearer ${tokenA}`);
    expect(deleted.status).toBe(200);
  });

  test('a user only sees their own readings', async () => {
    const res = await request(app).get('/api/readings').set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(200);
    expect(res.body.readings).toHaveLength(0);

    // and cannot delete someone else's reading
    const aliceReadings = await request(app).get('/api/readings').set('Authorization', `Bearer ${tokenA}`);
    const id = aliceReadings.body.readings[0].id;
    const del = await request(app).delete(`/api/readings/${id}`).set('Authorization', `Bearer ${tokenB}`);
    expect(del.status).toBe(404);
  });

  test('pagination works', async () => {
    const res = await request(app).get('/api/readings?page=2&limit=2').set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.readings).toHaveLength(2);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });
});

describe('reports', () => {
  test('daily report has highest, lowest, average and count', async () => {
    const res = await request(app).get(`/api/reports/daily?date=${DATE}`).set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(4);
    expect(res.body.highest).toBe(165);
    expect(res.body.lowest).toBe(90);
    expect(res.body.average).toBe(136.3); // (90+150+140+165)/4 = 136.25
    expect(res.body.readings[0].slot).toBe('morning');
  });

  test('month-to-date includes earlier days of the month', async () => {
    const res = await request(app)
      .get(`/api/reports/month-to-date?date=${DATE}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.from).toBe('2026-10-01');
    expect(res.body.count).toBe(5);
  });

  test('monthly report with no readings is empty', async () => {
    const res = await request(app).get(`/api/reports/monthly?date=${DATE}`).set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.from).toBe('2026-09-01');
    expect(res.body.to).toBe('2026-09-30');
    expect(res.body.count).toBe(0);
    expect(res.body.average).toBeNull();
  });
});

describe('doctor', () => {
  test('doctor cannot see a patient before they are assigned', async () => {
    const res = await request(app)
      .get(`/api/doctor/patients/1/reports/daily?date=${DATE}`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(res.status).toBe(403);
  });

  test('doctor can see reports of an assigned patient', async () => {
    const add = await request(app)
      .post('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ email: 'alice@test.com' });
    expect(add.status).toBe(201);

    const res = await request(app)
      .get(`/api/doctor/patients/${add.body.id}/reports/daily?date=${DATE}`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(4);
  });

  test('patient cannot use doctor routes', async () => {
    const res = await request(app).get('/api/doctor/patients').set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(403);
  });
});
