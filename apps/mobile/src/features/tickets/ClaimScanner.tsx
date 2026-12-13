import { CameraView, useCameraPermissions } from 'expo-camera';
import { CameraSlashIcon, QrCodeIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { haptic } from '@/design/haptics';
import { useTheme } from '@/design/theme';
import { radius } from '@/design/tokens';

import { scannedClaimCode } from './sharing';

/**
 * Scans the claim QR on a friend's phone (screen 23). A Loopi code opens
 * the preview; anything else says so and keeps scanning. Without camera
 * access it asks once, then points to Settings; typing always works.
 */
export function ClaimScanner({
  onCode,
  onType,
}: {
  onCode: (code: string) => void;
  onType: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [wrong, setWrong] = useState(false);
  const done = useRef(false);
  const lastWrong = useRef<string | undefined>(undefined);

  if (!permission) return <View className="aspect-square rounded-card bg-field" />;

  if (!permission.granted) {
    const blocked = !permission.canAskAgain;
    return (
      <View className="items-center rounded-card bg-surface p-5" style={{ gap: 12 }}>
        <View className="h-12 w-12 items-center justify-center rounded-tile bg-primary-soft">
          <CameraSlashIcon size={24} weight="duotone" color={colors.primaryText} />
        </View>
        <Text weight="extrabold" className="text-center text-[17px]">
          {t('claim.cameraTitle')}
        </Text>
        <Text className="text-center text-[15px] text-text-muted">
          {blocked ? t('claim.cameraBlocked') : t('claim.cameraBody')}
        </Text>
        <Button
          label={blocked ? t('claim.openSettings') : t('claim.allowCamera')}
          className="self-stretch"
          onPress={() => (blocked ? void Linking.openSettings() : void requestPermission())}
        />
        <Button
          label={t('claim.typeInstead')}
          variant="quiet"
          className="self-stretch"
          onPress={onType}
        />
      </View>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <View
        className="aspect-square overflow-hidden bg-black"
        style={{ borderRadius: radius.card }}
        accessible
        accessibilityLabel={t('claim.scannerLabel')}
      >
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => {
            if (done.current) return;
            const code = scannedClaimCode(data);
            if (code) {
              done.current = true;
              haptic.success();
              onCode(code);
            } else if (lastWrong.current !== data) {
              // Said once per code, not on every frame it stays in view.
              lastWrong.current = data;
              setWrong(true);
              haptic.error();
            }
          }}
        />
        {/* The square to aim at. */}
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View
            className="h-3/5 w-3/5 border-2 border-white/90"
            style={{ borderRadius: radius.inner }}
          />
        </View>
      </View>
      <View className="flex-row items-center justify-center" style={{ gap: 8 }}>
        <QrCodeIcon size={18} color={wrong ? colors.danger : colors.textMuted} />
        <Text
          weight="semibold"
          accessibilityLiveRegion="polite"
          className={`text-center text-[14px] ${wrong ? 'text-danger' : 'text-text-muted'}`}
        >
          {wrong ? t('claim.notLoopiCode') : t('claim.scanAim')}
        </Text>
      </View>
      <Button label={t('claim.typeInstead')} variant="quiet" onPress={onType} />
    </View>
  );
}
