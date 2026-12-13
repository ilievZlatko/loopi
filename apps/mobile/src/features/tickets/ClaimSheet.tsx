import { QrCodeIcon, TicketIcon, WarningCircleIcon, XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, TextInput, View } from 'react-native';

import { IconButton } from '@/design/components/IconButton';
import { session, useSession } from '@/core/api/api';
import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';

import { ClaimScanner } from './ClaimScanner';
import { productTint, useProductText } from './ProductIcon';
import {
  CODE_LENGTH,
  cleanCodeTyping,
  parseClaimInput,
  spacedCode,
  useClaim,
  useClaimPreview,
} from './sharing';
import { formatTicketDate } from './tickets';
import { TicketBand, TicketShape } from './TicketShape';

/**
 * Claim a ticket (screen 23): type the code a friend sent, or open their
 * link (which skips straight to the preview), then add the tickets.
 */
export function ClaimSheet({
  initialCode,
  onClose,
  onClaimed,
}: {
  initialCode?: string;
  onClose: () => void;
  onClaimed: () => void;
}) {
  const { t } = useTranslation();
  const guest = useSession().status === 'guest';
  const [code, setCode] = useState(() => (initialCode ? parseClaimInput(initialCode) : undefined));

  return (
    <View className="flex-1 px-5 pt-5" style={{ gap: 18 }}>
      <View className="flex-row items-start" style={{ gap: 12 }}>
        <Text weight="black" accessibilityRole="header" className="flex-1 text-2xl">
          {t('claim.title')}
        </Text>
        <IconButton icon={XIcon} label={t('common.close')} onPress={onClose} size="small" />
      </View>

      {guest ? (
        <View className="rounded-card bg-surface p-5" style={{ gap: 12 }}>
          <Text weight="extrabold" className="text-[17px]">
            {t('claim.signInTitle')}
          </Text>
          <Text className="text-[15px] text-text-muted">{t('claim.signInBody')}</Text>
          <Button label={t('claim.signIn')} onPress={() => session.showSignIn()} />
        </View>
      ) : code ? (
        <Preview code={code} onBack={() => setCode(undefined)} onClaimed={onClaimed} />
      ) : (
        <EnterCode
          initial={initialCode && !parseClaimInput(initialCode) ? initialCode : ''}
          onCode={setCode}
        />
      )}
    </View>
  );
}

/** "Type the code your friend sent you", a large code field and Continue. */
function EnterCode({ initial, onCode }: { initial: string; onCode: (code: string) => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [typed, setTyped] = useState(() => cleanCodeTyping(initial));
  const [scanning, setScanning] = useState(false);
  const code = parseClaimInput(typed);

  if (scanning) return <ClaimScanner onCode={onCode} onType={() => setScanning(false)} />;

  return (
    <View style={{ gap: 14 }}>
      <Text className="text-[15px] text-text-muted">{t('claim.typeCode')}</Text>
      <TextInput
        value={typed.length > 3 ? spacedCode(typed) : typed}
        onChangeText={(text) => {
          // A pasted link works too.
          const pasted = parseClaimInput(text);
          setTyped(pasted ?? cleanCodeTyping(text));
        }}
        autoFocus
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        maxLength={CODE_LENGTH + 1}
        returnKeyType="go"
        onSubmitEditing={() => code && onCode(code)}
        accessibilityLabel={t('claim.codeLabel')}
        placeholder="K7M 2QXR"
        placeholderTextColor={colors.textMuted}
        className="h-20 rounded-card bg-field text-center text-[34px] tracking-[4px] text-text"
        style={{ fontFamily: 'Inter_600SemiBold' }}
      />
      <Text className="text-center text-[13px] text-text-muted">{t('claim.codeHint')}</Text>
      <Button label={t('claim.continue')} disabled={!code} onPress={() => code && onCode(code)} />
      <Button
        label={t('claim.scanQr')}
        icon={QrCodeIcon}
        variant="quiet"
        onPress={() => setScanning(true)}
      />
    </View>
  );
}

/** Who shared what, until when, with Add to my tickets and Not now. */
function Preview({
  code,
  onBack,
  onClaimed,
}: {
  code: string;
  onBack: () => void;
  onClaimed: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const preview = useClaimPreview(code);
  const claim = useClaim();
  const productText = useProductText();

  if (preview.isPending) {
    return (
      <View className="items-center py-10">
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  const data = preview.data;
  const loadError =
    preview.error instanceof ApiException ? preview.error.code : preview.error ? 'unknown' : '';
  const claimError =
    claim.error instanceof ApiException ? claim.error.code : claim.error ? 'unknown' : '';
  // A share that can't be claimed any more reads as its reason.
  const closed =
    data && data.own
      ? 'own_transfer'
      : data && data.status !== 'pending'
        ? `transfer_${data.status}`
        : '';
  const problem = loadError || closed || claimError;

  if (!data || closed) {
    return (
      <View className="items-center rounded-card bg-surface p-6" style={{ gap: 10 }}>
        <WarningCircleIcon size={36} weight="duotone" color={colors.primaryText} />
        <Text weight="extrabold" className="text-center text-[17px]">
          {t(`claim.error.${problem}`, { defaultValue: t('claim.error.unknown') })}
        </Text>
        <Button label={t('claim.tryAnother')} variant="quiet" onPress={onBack} />
      </View>
    );
  }

  const { name } = productText(data.product_code);
  const until = `${formatTicketDate(data.expires_at, i18n.language)}, ${formatClock(data.expires_at, i18n.language)}`;
  return (
    <View style={{ gap: 16 }}>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
          <Text weight="black" className="text-[17px] text-ink">
            {data.sender_name ? data.sender_name.slice(0, 1).toUpperCase() : '?'}
          </Text>
        </View>
        <View className="flex-1">
          <Text weight="extrabold" className="text-[17px]">
            {data.sender_name
              ? t('claim.sharedBy', { name: data.sender_name, count: data.ticket_count })
              : t('claim.sharedByFriend', { count: data.ticket_count })}
          </Text>
          <Text className="text-[14px] text-text-muted">
            {t('claim.addBody', { count: data.ticket_count })}
          </Text>
        </View>
      </View>

      <TicketShape
        bare
        band={productTint(data.product_code)}
        stub={
          <View className="flex-row items-center" style={{ gap: 8 }}>
            <TicketIcon size={18} color={colors.textMuted} />
            <Text weight="semibold" className="flex-1 text-[14px] text-text-muted">
              {t('claim.claimBy', { time: until })}
            </Text>
          </View>
        }
      >
        <TicketBand tag={t('tickets.readyTag')}>
          <View className="flex-1">
            <Text weight="extrabold" numberOfLines={1} className="text-[19px] text-ink">
              {name}
            </Text>
            <Text weight="semibold" className="mt-0.5 text-[13px] text-ink opacity-70">
              {t('claim.riders', { count: data.ticket_count })}
            </Text>
          </View>
        </TicketBand>
      </TicketShape>

      {claimError ? (
        <Text
          weight="semibold"
          accessibilityRole="alert"
          className="text-center text-[13px] text-danger"
        >
          {t(`claim.error.${claimError}`, { defaultValue: t('claim.error.unknown') })}
        </Text>
      ) : null}
      <Button
        label={t('claim.add', { count: data.ticket_count })}
        variant="positive"
        loading={claim.isPending}
        onPress={() => claim.mutate(code, { onSuccess: onClaimed })}
      />
      <Button label={t('claim.notNow')} variant="quiet" onPress={onBack} />
    </View>
  );
}
