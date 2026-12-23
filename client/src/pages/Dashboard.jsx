import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';
import { getToday, formatDate } from '../utils';

const PAGE_SIZE = 10;

function Dashboard() {
  const [date, setDate] = useState(getToday());
  const [dayReadings, setDayReadings] = useState([]);
  const [history, setHistory] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  // bump this number to reload both lists
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    api
      .get('/readings', { params: { date, limit: 4 } })
      .then((res) => setDayReadings(res.data.readings))
      .catch((err) => setError(getErrorMessage(err)));
  }, [date, reloadKey]);

  useEffect(() => {
    api
      .get('/readings', { params: { page, limit: PAGE_SIZE } })
      .then((res) => {
        setHistory(res.data.readings);
        setTotalPages(Math.max(res.data.pagination.totalPages, 1));
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [page, reloadKey]);

  function showMessage(text) {
    setMessage(text);
    setTimeout(() => setMessage(''), 2500);
  }

  async function addReading(data) {
    await api.post('/readings', data);
    setDate(data.reading_date);
    setReloadKey(reloadKey + 1);
    showMessage('Reading added.');
  }

  async function updateReading(data) {
    await api.put(`/readings/${editing.id}`, data);
    setEditing(null);
    setReloadKey(reloadKey + 1);
    showMessage('Reading updated.');
  }

  function startEdit(reading) {
    setEditing(reading);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteReading(reading) {
    if (!window.confirm('Delete this reading?')) return;
    try {
      await api.delete(`/readings/${reading.id}`);
      setReloadKey(reloadKey + 1);
      showMessage('Reading deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="page">
      <h2>My readings</h2>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <div className="card">
        {editing ? (
          <>
            <h3>Edit reading</h3>
            <ReadingForm
              key={editing.id}
              reading={editing}
              onSave={updateReading}
              onCancel={() => setEditing(null)}
            />
          </>
        ) : (
          <>
            <h3>Add a reading</h3>
            <ReadingForm defaultDate={date} onSave={addReading} />
          </>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Readings on {formatDate(date)}</h3>
          <input type="date" value={date} max={getToday()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <p className="muted">{dayReadings.length} of 4 readings added</p>
        <ReadingList readings={dayReadings} onEdit={startEdit} onDelete={deleteReading} />
      </div>

      <div className="card">
        <h3>All readings</h3>
        <ReadingList readings={history} showDate onEdit={startEdit} onDelete={deleteReading} />
        <div className="pagination">
          <button className="small secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button className="small secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
