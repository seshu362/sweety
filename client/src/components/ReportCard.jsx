import { formatDate } from '../utils';

function ReportCard({ title, report }) {
  if (!report) {
    return <div className="card report-card">Loading...</div>;
  }

  const range =
    report.from === report.to ? formatDate(report.from) : `${formatDate(report.from)} – ${formatDate(report.to)}`;

  return (
    <div className="card report-card">
      <h3>{title}</h3>
      <p className="range">{range}</p>

      {report.count === 0 ? (
        <p className="empty">No readings for this period yet. Add one to see your numbers here.</p>
      ) : (
        <div className="stats">
          <div>
            <span className="stat-label">Highest</span>
            <span className="stat-value">{report.highest}</span>
          </div>
          <div>
            <span className="stat-label">Lowest</span>
            <span className="stat-value">{report.lowest}</span>
          </div>
          <div>
            <span className="stat-label">Average</span>
            <span className="stat-value">{report.average.toFixed(1)}</span>
          </div>
          <div>
            <span className="stat-label">Readings</span>
            <span className="stat-value">{report.count}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportCard;
