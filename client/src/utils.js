export const SLOTS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export function slotLabel(value) {
  const slot = SLOTS.find((s) => s.value === value);
  return slot ? slot.label : value;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

// today as YYYY-MM-DD in the user's timezone
export function getToday() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-10-15' -> '15 Oct 2026'
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

// same checks as the server, so the user sees the error right away
export function validateReading({ value, slot, reading_date }) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return 'Value must be between 40 and 600 mg/dl.';
  }
  if (!Number.isInteger(num)) {
    return 'Value must be a whole number.';
  }
  if (num < 40 || num > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }
  if (!slot) {
    return 'Please select a time slot.';
  }
  if (!reading_date) {
    return 'Please select a date.';
  }
  if (reading_date > getToday()) {
    return 'Date cannot be in the future.';
  }
  return null;
}
