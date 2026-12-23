import { useState } from 'react';
import { SLOTS, getToday, validateReading } from '../utils';
import { getErrorMessage } from '../api';

// used for adding a new reading and for editing one.
// onSave gets { value, slot, reading_date } and should return a promise.
function ReadingForm({ reading, defaultDate, onSave, onCancel }) {
  const [value, setValue] = useState(reading ? String(reading.value) : '');
  const [slot, setSlot] = useState(reading ? reading.slot : 'morning');
  const [date, setDate] = useState(reading ? reading.reading_date : defaultDate || getToday());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const data = { value: value.trim(), slot, reading_date: date };
    const validationError = validateReading(data);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      await onSave({ ...data, value: Number(data.value) });
      if (!reading) {
        setValue(''); // clear the box after adding
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setSaving(false);
  }

  return (
    <form className="reading-form" onSubmit={handleSubmit} noValidate>
      <div className="form-row">
        <label>
          Date
          <input type="date" value={date} max={getToday()} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label>
          Time slot
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Value (mg/dl)
          <input
            type="number"
            placeholder="e.g. 110"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="form-buttons">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : reading ? 'Update reading' : 'Add reading'}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ReadingForm;
