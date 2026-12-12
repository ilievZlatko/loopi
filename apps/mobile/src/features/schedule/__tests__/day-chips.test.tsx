import { fireEvent, render, screen } from '@testing-library/react-native';

import { DayChips } from '../parts';

jest.mock('@/core/preferences', () => ({ useReduceMotion: () => true }));

const days = ['2026-12-12', '2026-12-13', '2026-12-14'];

describe('DayChips', () => {
  it('picks any later day from the calendar', async () => {
    const onChange = jest.fn();
    await render(<DayChips days={days} value="2026-12-12" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pick a date' }));
    await fireEvent.press(screen.getByRole('button', { name: /December 28/ }));
    expect(onChange).toHaveBeenCalledWith('2026-12-28');
  });

  it("doesn't pick a day before today", async () => {
    const onChange = jest.fn();
    await render(<DayChips days={days} value="2026-12-12" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pick a date' }));
    await fireEvent.press(screen.getByRole('button', { name: /December 11/ }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows a day picked further on as its own selected tile', async () => {
    await render(<DayChips days={days} value="2026-12-28" onChange={jest.fn()} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[3]!.props.accessibilityState).toEqual({ selected: true });
  });
});
