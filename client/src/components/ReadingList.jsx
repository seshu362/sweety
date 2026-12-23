import { slotLabel, formatDate } from '../utils';

// table of readings. onEdit / onDelete are optional (reports don't need them)
function ReadingList({ readings, showDate, onEdit, onDelete }) {
  if (readings.length === 0) {
    return <p className="empty">No readings yet.</p>;
  }

  return (
    <table className="readings-table">
      <thead>
        <tr>
          {showDate && <th>Date</th>}
          <th>Slot</th>
          <th>Value</th>
          {(onEdit || onDelete) && <th></th>}
        </tr>
      </thead>
      <tbody>
        {readings.map((r) => (
          <tr key={r.id}>
            {showDate && <td>{formatDate(r.reading_date)}</td>}
            <td>{slotLabel(r.slot)}</td>
            <td>
              <span className={r.value > 180 ? 'value high' : r.value < 70 ? 'value low' : 'value'}>
                {r.value} mg/dl
              </span>
            </td>
            {(onEdit || onDelete) && (
              <td className="actions">
                {onEdit && (
                  <button className="small secondary" onClick={() => onEdit(r)}>
                    Edit
                  </button>
                )}
                {onDelete && (
                  <button className="small danger" onClick={() => onDelete(r)}>
                    Delete
                  </button>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default ReadingList;
