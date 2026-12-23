const { SLOTS, SLOT_LABELS } = require('./slots');
const { isValidDate, isFutureDate } = require('./dates');

// checks the fields of a reading (value, slot, date).
// returns an error message, or null if everything is ok.
// the "one per slot" and "max 4 per day" rules need the database,
// so they are checked in the readings route.
function validateReading(data) {
  const { value, slot, reading_date } = data;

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

  if (!slot || !SLOTS.includes(slot)) {
    return 'Please select a valid time slot.';
  }

  if (!reading_date || !isValidDate(reading_date)) {
    return 'Please select a valid date.';
  }
  if (isFutureDate(reading_date)) {
    return 'Date cannot be in the future.';
  }

  return null;
}

function duplicateSlotMessage(slot) {
  const label = SLOT_LABELS[slot];
  // "an After lunch" but "a Morning"
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

const MAX_READINGS_MESSAGE = 'You can add only 4 readings per day.';

module.exports = { validateReading, duplicateSlotMessage, MAX_READINGS_MESSAGE };
