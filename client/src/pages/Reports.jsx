import { useCallback } from 'react';
import api from '../api';
import ReportsView from '../components/ReportsView';

function Reports() {
  // useCallback so ReportsView doesn't reload in a loop
  const loadReport = useCallback(async (type, date) => {
    const res = await api.get(`/reports/${type}`, { params: { date } });
    return res.data;
  }, []);

  return (
    <div className="page">
      <h2>My reports</h2>
      <ReportsView loadReport={loadReport} />
    </div>
  );
}

export default Reports;
