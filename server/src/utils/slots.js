// the 4 time slots of a day, in the order they happen
const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

// sort readings by date and then by slot order
function sortReadings(readings) {
  return readings.sort((a, b) => {
    if (a.reading_date !== b.reading_date) {
      return a.reading_date < b.reading_date ? -1 : 1;
    }
    return SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot);
  });
}

module.exports = { SLOTS, SLOT_LABELS, sortReadings };
