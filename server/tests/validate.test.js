const { validateReading, duplicateSlotMessage } = require('../src/utils/validate');

const good = { value: 120, slot: 'morning', reading_date: '2026-10-15' };

describe('validateReading', () => {
  test('valid reading passes', () => {
    expect(validateReading(good)).toBeNull();
  });

  test('value is required', () => {
    expect(validateReading({ ...good, value: '' })).toBe('Please enter a glucose value.');
    expect(validateReading({ ...good, value: undefined })).toBe('Please enter a glucose value.');
  });

  test('value must be between 40 and 600', () => {
    expect(validateReading({ ...good, value: 39 })).toBe('Value must be between 40 and 600 mg/dl.');
    expect(validateReading({ ...good, value: 601 })).toBe('Value must be between 40 and 600 mg/dl.');
    expect(validateReading({ ...good, value: 'abc' })).toBe('Value must be between 40 and 600 mg/dl.');
    // edges are allowed
    expect(validateReading({ ...good, value: 40 })).toBeNull();
    expect(validateReading({ ...good, value: 600 })).toBeNull();
  });

  test('value must be a whole number', () => {
    expect(validateReading({ ...good, value: 120.5 })).toBe('Value must be a whole number.');
  });

  test('slot must be one of the 4 slots', () => {
    expect(validateReading({ ...good, slot: 'midnight' })).toBe('Please select a valid time slot.');
  });

  test('date cannot be in the future', () => {
    expect(validateReading({ ...good, reading_date: '2999-01-01' })).toBe('Date cannot be in the future.');
  });
});

test('duplicate slot message uses the slot name', () => {
  expect(duplicateSlotMessage('after_lunch')).toBe('You already have an After lunch reading for this date.');
  expect(duplicateSlotMessage('morning')).toBe('You already have a Morning (fasting) reading for this date.');
});
