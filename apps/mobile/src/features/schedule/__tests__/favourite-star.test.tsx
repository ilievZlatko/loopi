import { fireEvent, render, screen } from '@testing-library/react-native';

import { askToSignIn } from '@/features/auth/sign-in-prompt';

import { FavouriteStar } from '../FavouriteStar';

const mockMutate = jest.fn();
let mockSignedIn = false;
let mockFavourites = { lines: [] as string[], stops: [] as string[] };

jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn() }));
jest.mock('@/features/auth/sign-in-prompt', () => ({ askToSignIn: jest.fn() }));
jest.mock('../favourites', () => ({
  useFavourites: () => ({ signedIn: mockSignedIn, favourites: mockFavourites }),
  useToggleFavourite: () => ({ mutate: mockMutate }),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('FavouriteStar', () => {
  it('asks a guest to sign in instead of starring', async () => {
    mockSignedIn = false;
    await render(<FavouriteStar kind="lines" id="1:7" name="Line 7" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add Line 7 to favourites' }));
    expect(askToSignIn).toHaveBeenCalledWith('favourite');
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('stars and unstars for a rider', async () => {
    mockSignedIn = true;
    mockFavourites = { lines: [], stops: ['1:1000'] };
    await render(<FavouriteStar kind="stops" id="1:1000" name="Opera" />);
    const star = screen.getByRole('button', { name: 'Remove Opera from favourites' });
    expect(star.props.accessibilityState).toEqual({ selected: true });
    await fireEvent.press(star);
    expect(mockMutate).toHaveBeenCalledWith({ kind: 'stops', id: '1:1000', on: false });
    expect(askToSignIn).not.toHaveBeenCalled();
  });
});
