# Sweety – Blood Glucose Tracker

Sweety is a small web app where a diabetes patient can save up to 4 blood glucose readings a day
and see daily, month-to-date and monthly reports.

**Stack:** Node.js + Express, PostgreSQL, React (Vite). Redis + BullMQ for the bonus parts.

**Live demo:** https://sweety-5ifn.onrender.com
(free hosting, the first load can take ~50 seconds while the server wakes up)

- Patient login: `demo@sweety.com` / `demo1234`
- Doctor login: `doctor@sweety.com` / `doctor1234`

## Features

**Required**
- Sign up / log in (passwords hashed with bcrypt, JWT tokens)
- Each user only sees their own readings
- Add, view, edit and delete readings (date, slot, value in mg/dl)
- Validation with clear messages (in the UI and in the API):
  - value required, whole number between 40 and 600
  - only one reading per slot per day
  - max 4 readings per day
  - date cannot be in the future
- Reports: daily, month-to-date and previous month, each with highest, lowest,
  average (1 decimal) and count, plus a friendly empty state. The daily report lists each reading.

**Bonus (all done)**
- Pagination on `GET /api/readings?page=1&limit=20`
- Line chart of the month (Recharts) on the reports page
- `docker-compose.yml` that starts PostgreSQL, Redis, the API and the frontend
- Frontend tests for the reading form (React Testing Library + Vitest)
- Report results are cached in Redis and cleared when a reading is added, edited or deleted
- Background job with BullMQ: every day at 20:00 it writes a reminder to `reminder_logs`
  for each patient with fewer than 4 readings that day
- Doctor role: a doctor can add patients by email and view their reports

## Project structure

```
server/
  sql/schema.sql          tables
  scripts/setupDb.js      creates the database + tables
  scripts/seed.js         demo users and sample readings
  scripts/runReminder.js  runs the reminder job once
  src/
    app.js, index.js
    db.js, cache.js
    middleware/auth.js
    routes/               auth, readings, reports, doctor
    services/reportService.js
    jobs/reminderJob.js
    utils/                dates, slots, validate
  tests/                  jest + supertest
client/
  src/
    pages/                Login, Signup, Dashboard, Reports, DoctorDashboard
    components/           ReadingForm, ReadingList, ReportCard, ReportsView, MonthChart, Navbar
    api.js, utils.js
docker-compose.yml
```

## How to install

You need **Node.js 20+** and **PostgreSQL 14+**. Redis is optional (the app works without it,
you just don't get the cache and the reminder job). On Windows I used
[Memurai](https://www.memurai.com/) as Redis.

```bash
git clone https://github.com/seshu362/sweety.git
cd sweety

cd server
npm install
cd ../client
npm install
```

## How to set up the database

1. Copy the env file and fill in your postgres user/password:

   ```bash
   cd server
   cp .env.example .env
   ```

2. Create the databases and tables (this creates `sweety` and `sweety_test`):

   ```bash
   npm run db:setup
   ```

   (If you prefer psql: `createdb sweety` and `psql -d sweety -f sql/schema.sql`)

3. Add the demo data:

   ```bash
   npm run seed
   ```

   Demo logins:
   - Patient: `demo@sweety.com` / `demo1234`
   - Doctor: `doctor@sweety.com` / `doctor1234` (already has the demo patient assigned)

## How to run

Server (http://localhost:5000):

```bash
cd server
npm run dev
```

Client (http://localhost:5173), in another terminal:

```bash
cd client
npm run dev
```

The Vite dev server forwards `/api` to `localhost:5000`, so no extra config is needed.

Run the reminder job once by hand (instead of waiting for 20:00):

```bash
cd server
npm run reminder
```

### With Docker

```bash
docker compose up --build
docker compose exec server npm run seed
```

Then open http://localhost:8080.

## How to run tests

```bash
cd server
npm test     # validation, date ranges and API tests (uses the sweety_test database)

cd client
npm test     # ReadingForm tests
```

The API tests empty the `TEST_DATABASE_URL` database before they run, so never point it at real data.

## API

All routes except auth need `Authorization: Bearer <token>`.

| Method | Route | Notes |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password, role? }` |
| POST | `/api/auth/login` | `{ email, password }` |
| GET | `/api/readings?page=&limit=&date=` | paginated, newest first |
| POST | `/api/readings` | `{ reading_date, slot, value }` |
| PUT | `/api/readings/:id` | same body |
| DELETE | `/api/readings/:id` | |
| GET | `/api/reports/daily?date=` | |
| GET | `/api/reports/month-to-date?date=` | 1st of month → date |
| GET | `/api/reports/monthly?date=` | whole previous month |
| GET | `/api/doctor/patients` | doctor only |
| POST | `/api/doctor/patients` | `{ email }` assign a patient |
| DELETE | `/api/doctor/patients/:id` | |
| GET | `/api/doctor/patients/:id/reports/:type?date=` | only assigned patients |

Slots are `morning`, `after_breakfast`, `after_lunch`, `after_dinner`.

## Deployment

The app is deployed as **one Render web service**: Express serves the API under `/api` and also
serves the built React app (`client/dist`), so everything is on one URL. The database is a free
Postgres on Neon.

1. **Database:** create a free Postgres project on [Neon](https://neon.tech) and copy the
   connection string (use "Copy snippet" so you get the real password).
2. Create the tables and demo data from your computer:

   ```bash
   cd server
   DATABASE_URL="<neon connection string>" npm run db:setup
   DATABASE_URL="<neon connection string>" npm run seed
   ```

3. **App on [Render](https://render.com):** New → **Blueprint** → pick this repo. Render reads
   [`render.yaml`](render.yaml) and creates the web service (Singapore, free plan). It asks for
   one value: `DATABASE_URL` = the Neon connection string. `JWT_SECRET` is generated by Render.
4. Wait for the build to finish and open the `https://sweety-xxxx.onrender.com` URL.

Redis is not set up in the deployed version (`REDIS_URL` is empty), so the cache and the reminder
job are off there. The app works the same without them. To turn them on, create a free Redis on
[Upstash](https://upstash.com) and add `REDIS_URL` in Render.

Note: Render's free services sleep after ~15 minutes without traffic, so the first request can
take ~30–50 seconds.

## Notes

### Assumptions
- **Timezone:** dates are plain `YYYY-MM-DD` strings. "Future date" is checked against the
  server's local date (and the browser's date in the UI). For a real app the user's
  timezone should be stored and used.
- **Monthly report** means the whole month *before* the selected date (as in the example:
  15 Oct → 1–30 Sep).
- **Decimal values** like 120.5 get the message "Value must be a whole number." because the
  range message would be confusing for a value that is inside the range.
- **Max 4 per day vs one per slot:** since there are only 4 slots, a 5th reading always also
  repeats a slot. I check the 4-per-day rule first so that message actually shows up.
- Reports can be opened for any valid date, also a future one (it will just be empty).
- **Doctor role:** a doctor adds a patient by their email. In a real app the patient should
  accept the request first. Doctors only view reports, they can't add readings.
- The reminder job only *logs* reminders (console + `reminder_logs` table). It doesn't send
  emails.
- The value is stored as an integer and also checked by a database `CHECK` constraint, and
  `UNIQUE(user_id, reading_date, slot)` protects against two requests at the same time.

### What I would improve with more time
- Refresh tokens / httpOnly cookies instead of keeping the JWT in localStorage
- Store the user's timezone
- Let patients accept or reject a doctor, and let doctors see the readings list too
- Send real reminder emails or push notifications
- Use `SCAN` instead of `KEYS` to clear cache keys if there are many users
- More frontend tests (reports page, login), and an end-to-end test with Playwright
- Database migrations tool (e.g. node-pg-migrate) instead of one schema file
- Show target ranges (e.g. 70–180) and colors in the chart, export reports as PDF

## Screenshots

| Login | Readings |
|---|---|
| ![login](screenshots/1-login.jpg) | ![readings](screenshots/2-readings.jpg) |
| **Validation error** | **Reports** |
| ![error](screenshots/3-validation-error.jpg) | ![reports](screenshots/4-reports.jpg) |
| **Monthly chart** | **Doctor view** |
| ![chart](screenshots/5-chart.jpg) | ![doctor](screenshots/6-doctor.jpg) |
