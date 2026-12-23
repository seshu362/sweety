import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import ReportsView from '../components/ReportsView';

function DoctorDashboard() {
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function loadPatients() {
    api
      .get('/doctor/patients')
      .then((res) => setPatients(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }

  useEffect(() => {
    loadPatients();
  }, []);

  async function addPatient(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/doctor/patients', { email });
      setEmail('');
      loadPatients();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function removePatient(patient) {
    if (!window.confirm(`Remove ${patient.name} from your patients?`)) return;
    await api.delete(`/doctor/patients/${patient.id}`);
    if (selected && selected.id === patient.id) setSelected(null);
    loadPatients();
  }

  const selectedId = selected ? selected.id : null;
  const loadReport = useCallback(
    async (type, date) => {
      const res = await api.get(`/doctor/patients/${selectedId}/reports/${type}`, { params: { date } });
      return res.data;
    },
    [selectedId]
  );

  return (
    <div className="page">
      <h2>My patients</h2>

      <div className="card">
        <form className="inline-form" onSubmit={addPatient}>
          <input
            type="email"
            placeholder="Patient email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit">Add patient</button>
        </form>
        {error && <p className="error">{error}</p>}

        {patients.length === 0 ? (
          <p className="empty">No patients yet. Add a patient using their email.</p>
        ) : (
          <ul className="patient-list">
            {patients.map((p) => (
              <li key={p.id} className={selectedId === p.id ? 'active' : ''}>
                <button className="link-button" onClick={() => setSelected(p)}>
                  {p.name} <span className="muted">({p.email})</span>
                </button>
                <button className="small danger" onClick={() => removePatient(p)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <>
          <h2>Reports for {selected.name}</h2>
          <ReportsView key={selected.id} loadReport={loadReport} />
        </>
      )}
    </div>
  );
}

export default DoctorDashboard;
