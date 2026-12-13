import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { HouseIcon } from 'phosphor-react-native';

import { ApiException } from '@/core/api/errors';

import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { ErrorState } from '../components/ErrorState';
import { Skeleton } from '../components/Skeleton';
import { MAX_FONT_SCALE, Text } from '../components/Text';
import { haptic } from '../haptics';

jest.mock('@/core/preferences', () => ({ useReduceMotion: () => true }));

beforeEach(() => jest.clearAllMocks());

describe('Chip', () => {
  it('reads out as selected and ticks only when the choice changes', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <Chip label="Bus" selected={false} onPress={onPress} icon={HouseIcon} />,
    );
    const chip = screen.getByRole('radio', { name: 'Bus' });
    expect(chip.props.accessibilityState).toEqual({ selected: false });
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);

    await rerender(<Chip label="Bus" selected onPress={onPress} role="tab" />);
    const tab = screen.getByRole('tab', { name: 'Bus' });
    expect(tab.props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(tab);
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorState', () => {
  it('says what failed, and retries', async () => {
    const onRetry = jest.fn();
    await render(
      <ErrorState
        error={new ApiException('server', 500)}
        onRetry={onRetry}
        title="Tickets didn't load"
        body="Something went wrong on our side."
      />,
    );
    expect(screen.getByText("Tickets didn't load")).toBeTruthy();
    expect(screen.getByText('Something went wrong on our side.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('says offline when there is no connection', async () => {
    await render(
      <ErrorState
        error={new ApiException('offline')}
        onRetry={jest.fn()}
        title="Tickets didn't load"
      />,
    );
    expect(screen.getByText("You're offline")).toBeTruthy();
    expect(screen.getByText('Check your connection and try again.')).toBeTruthy();
    expect(screen.queryByText("Tickets didn't load")).toBeNull();
  });
});

describe('Skeleton', () => {
  it('reads out as loading', async () => {
    await render(<Skeleton rows={3} label="Loading the timetable" />);
    expect(screen.getByLabelText('Loading the timetable')).toBeTruthy();
  });
});

describe('haptic', () => {
  it('never throws, even without a haptics engine', () => {
    jest.mocked(Haptics.impactAsync).mockImplementationOnce(() => {
      throw new Error('no engine');
    });
    expect(() => haptic.light()).not.toThrow();
    jest.mocked(Haptics.notificationAsync).mockRejectedValueOnce(new Error('off'));
    expect(() => haptic.success()).not.toThrow();
  });
});

describe('large text', () => {
  it('lets text grow up to double, unless a screen says otherwise', async () => {
    await render(<Text>Next bus</Text>);
    expect(screen.getByText('Next bus').props.maxFontSizeMultiplier).toBe(MAX_FONT_SCALE);
    await render(<Text maxFontSizeMultiplier={1.3}>12:45</Text>);
    expect(screen.getByText('12:45').props.maxFontSizeMultiplier).toBe(1.3);
  });

  it('grows buttons with their label and gives small ones a 44-point target', async () => {
    await render(<Button label="Retry" size="small" />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button.props.hitSlop).toBe(4);
  });
});
