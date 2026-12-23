import { useEffect, useState } from 'react';
import ReportCard from './ReportCard';
import ReadingList from './ReadingList';
import MonthChart from './MonthChart';
import { getToday } from '../utils';
import { getErrorMessage } from '../api';

// shows the 3 reports for a date. loadReport(type, date) must return the report data.
// used by the patient Reports page and by the doctor page.
function ReportsView({ loadReport }) {
  const [date, setDate] = useState(getToday());
  const [daily, setDaily] = useState(null);
  const [monthToDate, setMonthToDate] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return;
    setError('');
    setDaily(null);
    setMonthToDate(null);
    setMonthly(null);

    Promise.all([loadReport('daily', date), loadReport('month-to-date', date), loadReport('monthly', date)])
      .then(([d, mtd, m]) => {
        setDaily(d);
        setMonthToDate(mtd);
        setMonthly(m);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [date, loadReport]);

  return (
    <div>
      <div className="toolbar">
        <label>
          Selected date{' '}
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="report-grid">
        <ReportCard title="Daily" report={daily} />
        <ReportCard title="Month-to-date" report={monthToDate} />
        <ReportCard title="Previous month" report={monthly} />
      </div>

      <div className="card">
        <h3>Readings on the selected day</h3>
        {daily && <ReadingList readings={daily.readings} />}
      </div>

      <div className="card">
        <h3>This month so far (daily average)</h3>
        {monthToDate && <MonthChart readings={monthToDate.readings} />}
      </div>
    </div>
  );
}

export default ReportsView;
