import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingForm from './ReadingForm';

describe('ReadingForm', () => {
  test('shows an error when value is empty', async () => {
    const onSave = vi.fn();
    render(<ReadingForm defaultDate="2026-10-15" onSave={onSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSave).not.toHaveBeenCalled();
  });

  test('shows an error when value is out of range', async () => {
    const onSave = vi.fn();
    render(<ReadingForm defaultDate="2026-10-15" onSave={onSave} />);

    await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '700');
    await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');
    expect(onSave).not.toHaveBeenCalled();
  });

  test('shows an error for a future date', async () => {
    const onSave = vi.fn();
    render(<ReadingForm defaultDate="2999-01-01" onSave={onSave} />);

    await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '120');
    await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
  });

  test('calls onSave with the reading', async () => {
    const onSave = vi.fn().mockResolvedValue();
    render(<ReadingForm defaultDate="2026-10-15" onSave={onSave} />);

    await userEvent.selectOptions(screen.getByLabelText('Time slot'), 'after_lunch');
    await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '135');
    await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(onSave).toHaveBeenCalledWith({ value: 135, slot: 'after_lunch', reading_date: '2026-10-15' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('shows the error message from the server', async () => {
    const onSave = vi.fn().mockRejectedValue({
      response: { data: { error: 'You already have an After lunch reading for this date.' } },
    });
    render(<ReadingForm defaultDate="2026-10-15" onSave={onSave} />);

    await userEvent.selectOptions(screen.getByLabelText('Time slot'), 'after_lunch');
    await userEvent.type(screen.getByLabelText('Value (mg/dl)'), '135');
    await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });

  test('fills the fields when editing', () => {
    const reading = { id: 1, value: 150, slot: 'after_dinner', reading_date: '2026-10-14' };
    render(<ReadingForm reading={reading} onSave={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByLabelText('Value (mg/dl)')).toHaveValue(150);
    expect(screen.getByLabelText('Time slot')).toHaveValue('after_dinner');
    expect(screen.getByRole('button', { name: 'Update reading' })).toBeInTheDocument();
  });
});
