import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import SignInScreen from '@/app/(auth)/sign-in';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('expo-apple-authentication', () => ({ isAvailableAsync: async () => false }));
jest.mock('expo-crypto', () => ({}));

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <SignInScreen />
    </QueryClientProvider>,
  );
}

describe('Sign in', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('checks the email before calling the API', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"email":true,"google":false,"apple":false}', { status: 200 }),
    );
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(
      fetchMock.mock.calls.every(([req]) => !String((req as Request).url).includes('/login')),
    ).toBe(true);
  });

  it('shows the API answer for a wrong password', async () => {
    fetchMock.mockImplementation(async (req: Request) =>
      req.url.endsWith('/v1/auth/login')
        ? new Response('{"error":{"code":"invalid_credentials","message":"x"}}', {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        : new Response('{"email":true,"google":false,"apple":false}', { status: 200 }),
    );
    await renderScreen();
    await fireEvent.changeText(screen.getByLabelText('Email'), 'ana@example.com');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'wrong password');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() =>
      expect(screen.getByText("That email or password isn't right.")).toBeTruthy(),
    );
  });

  it('shows Google and Apple before they are set up, and says so on tap', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"email":true,"google":false,"apple":false}', { status: 200 }),
    );
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue with Apple' }));
    expect(
      await screen.findByText("Signing in with Apple isn't available yet. Use your email for now."),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy();
    expect(
      fetchMock.mock.calls.every(([req]) => !String((req as Request).url).includes('/oauth/')),
    ).toBe(true);
  });
});
