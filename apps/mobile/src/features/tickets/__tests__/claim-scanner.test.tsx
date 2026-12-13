import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ClaimScanner } from '../ClaimScanner';

let mockPermission: { granted: boolean; canAskAgain: boolean } | null = null;
const mockRequest = jest.fn();
let mockScan: ((result: { data: string }) => void) | undefined;

jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [mockPermission, mockRequest],
  CameraView: (props: { onBarcodeScanned: (result: { data: string }) => void }) => {
    mockScan = props.onBarcodeScanned;
    return null;
  },
}));
jest.mock('@/design/haptics', () => ({
  haptic: { success: jest.fn(), error: jest.fn(), light: jest.fn(), selection: jest.fn() },
}));

describe('ClaimScanner', () => {
  it('asks for the camera', async () => {
    mockPermission = { granted: false, canAskAgain: true };
    await render(<ClaimScanner onCode={jest.fn()} onType={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Allow camera' }));
    expect(mockRequest).toHaveBeenCalled();
  });

  it('points to Settings once the camera was refused', async () => {
    mockPermission = { granted: false, canAskAgain: false };
    await render(<ClaimScanner onCode={jest.fn()} onType={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Open Settings' })).toBeTruthy();
  });

  it('opens a Loopi code once, and says when a QR is something else', async () => {
    mockPermission = { granted: true, canAskAgain: true };
    const onCode = jest.fn();
    await render(<ClaimScanner onCode={onCode} onType={jest.fn()} />);
    await act(() => mockScan!({ data: 'https://example.com/menu' }));
    expect(screen.getByText("That QR code isn't a Loopi ticket")).toBeTruthy();
    expect(onCode).not.toHaveBeenCalled();

    await act(() => mockScan!({ data: 'loopi://claim/K7M2QXR' }));
    await act(() => mockScan!({ data: 'loopi://claim/K7M2QXR' }));
    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onCode).toHaveBeenCalledWith('K7M2QXR');
  });

  it('lets the rider type the code instead', async () => {
    mockPermission = { granted: true, canAskAgain: true };
    const onType = jest.fn();
    await render(<ClaimScanner onCode={jest.fn()} onType={onType} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Type the code instead' }));
    expect(onType).toHaveBeenCalled();
  });
});
