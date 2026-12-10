import { SunIcon, TicketIcon, WifiSlashIcon, XIcon } from 'phosphor-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { EmptyState } from '@/design/components/EmptyState';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';
import { useProductText } from '@/features/tickets/ProductIcon';
import { useMyTickets } from '@/features/tickets/queries';

import { useBrightScreen } from './brightness';
import { CountdownRing } from './CountdownRing';
import { shortCode } from './qr';
import { ticketTiming } from './timing';
import { useActiveCredentials, useFrame, useNow, useWalletStatus } from './useWallet';
import type { StoredCredential } from './wallet';

const QR_SIZE = 232;

/** Screen 21: the running ticket's QR code, which changes every 30 seconds and works offline. */
export function ActiveTicket({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const credentials = useActiveCredentials();
  const { loaded, failed } = useWalletStatus();
  const tickets = useMyTickets();
  const [chosen, setChosen] = useState(0);
  useBrightScreen();

  const credential = credentials[Math.min(chosen, credentials.length - 1)];
  const waiting = tickets.data?.some((x) => x.status === 'active') ?? false;

  return (
    <View className="flex-1">
      <View className="flex-row items-start px-5 pb-3 pt-2" style={{ gap: 12 }}>
        <View className="flex-1">
          <Text weight="black" accessibilityRole="header" className="text-[28px]">
            {t('wallet.title')}
          </Text>
          <Text className="text-[15px] text-text-muted">{t('wallet.subtitle')}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          hitSlop={8}
          className="h-11 w-11 items-center justify-center rounded-full bg-field"
        >
          <XIcon size={20} color={colors.text} />
        </Pressable>
      </View>

      {credential ? (
        <ScrollView contentContainerClassName="px-5 pb-8" contentContainerStyle={{ gap: 14 }}>
          {credentials.length > 1 ? (
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {credentials.map((c, i) => (
                <Choice
                  key={c.signed}
                  credential={c}
                  selected={c === credential}
                  onPress={() => setChosen(i)}
                />
              ))}
            </View>
          ) : null}
          <TicketPaper credential={credential} />
          <View className="flex-row items-center justify-center" style={{ gap: 6 }}>
            <SunIcon size={16} color={colors.textMuted} />
            <Text weight="semibold" className="text-[13px] text-text-muted">
              {t('wallet.brightness')}
            </Text>
          </View>
        </ScrollView>
      ) : !loaded || (waiting && !failed) ? (
        <View className="flex-1 items-center justify-center" style={{ gap: 12 }}>
          <ActivityIndicator color={colors.textMuted} />
          {loaded ? (
            <Text weight="semibold" className="text-[15px] text-text-muted">
              {t('wallet.preparing')}
            </Text>
          ) : null}
        </View>
      ) : waiting ? (
        <EmptyState
          icon={WifiSlashIcon}
          title={t('wallet.title')}
          body={t('wallet.preparingFailed')}
        />
      ) : (
        <EmptyState icon={TicketIcon} title={t('wallet.noneTitle')} body={t('wallet.noneBody')} />
      )}
    </View>
  );
}

function Choice({
  credential,
  selected,
  onPress,
}: {
  credential: StoredCredential;
  selected: boolean;
  onPress: () => void;
}) {
  const { name } = useProductText()(credential.productCode);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`rounded-full border-2 px-4 py-2 ${
        selected ? 'border-ink bg-primary' : 'border-transparent bg-field'
      }`}
    >
      <Text weight="semibold" className={`text-[14px] ${selected ? 'text-ink' : ''}`}>
        {name}
        {credential.ticketIds.length > 1 ? ` × ${credential.ticketIds.length}` : ''}
      </Text>
    </Pressable>
  );
}

/** The ticket as a paper card: the QR code, a perforation, then what it is and how long it runs. */
function TicketPaper({ credential }: { credential: StoredCredential }) {
  const { t, i18n } = useTranslation();
  const { colors, cardShadow } = useTheme();
  const { frame, nextIn } = useFrame(credential);
  const now = useNow(1000);
  const { name } = useProductText()(credential.productCode);
  const code = useMemo(() => shortCode(credential.signed), [credential.signed]);
  const riders = credential.ticketIds.length;
  const timing = ticketTiming(credential.validFrom, credential.validUntil, now);
  const clock = (ms: number) => formatClock(new Date(ms).toISOString(), i18n.language);

  return (
    <View className="rounded-card bg-surface" style={cardShadow}>
      <View className="items-center px-6 pb-5 pt-7">
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('wallet.qrLabel')}
          className="items-center justify-center rounded-field bg-white p-3"
          style={{ width: QR_SIZE + 24, height: QR_SIZE + 24 }}
        >
          {frame ? (
            <QRCode
              value={frame}
              size={QR_SIZE}
              ecl="M"
              color="#000000"
              backgroundColor="#FFFFFF"
            />
          ) : (
            <ActivityIndicator color={colors.textMuted} />
          )}
        </View>
        <Text weight="semibold" className="mt-3 text-[13px] text-text-muted">
          {t('wallet.nextCode', { count: nextIn })}
        </Text>
        <Text
          weight="black"
          accessibilityLabel={t('wallet.codeLabel', { code: code.split('').join(' ') })}
          className="mt-1 text-[22px] tracking-[4px]"
        >
          {code}
        </Text>
      </View>

      <Perforation />

      <View className="px-6 pb-6 pt-4" style={{ gap: 16 }}>
        <View className="flex-row items-center" style={{ gap: 14 }}>
          <CountdownRing size={64} stroke={9} progress={timing.progress}>
            <Text weight="black" className="text-[15px]">
              {timing.left.count}
            </Text>
          </CountdownRing>
          <View className="flex-1">
            <Text weight="extrabold" className="text-[17px]">
              {name}
            </Text>
            <Text weight="semibold" className="text-[13px] text-text-muted">
              {riders > 1 ? t('wallet.groupTicket', { count: riders }) : t('wallet.personal')}
            </Text>
            <Text weight="bold" className="text-[13px]">
              {t(`tickets.left.${timing.left.unit}`, { count: timing.left.count })}
            </Text>
          </View>
          <View className="rounded-full bg-accent px-3 py-1">
            <Text weight="extrabold" className="text-[12px] text-on-accent">
              {t('tickets.activeTag')}
            </Text>
          </View>
        </View>
        <View className="flex-row" style={{ gap: 12 }}>
          <Time label={t('wallet.from')} value={clock(credential.validFrom)} />
          <Time label={t('wallet.until')} value={clock(credential.validUntil)} />
        </View>
      </View>
    </View>
  );
}

function Time({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-field bg-field px-4 py-3">
      <Text weight="bold" className="text-[12px] uppercase text-text-muted">
        {label}
      </Text>
      <Text weight="black" className="text-[20px]">
        {value}
      </Text>
    </View>
  );
}

/** A dashed tear line with half circles cut from each side. */
function Perforation() {
  return (
    <View className="flex-row items-center" importantForAccessibility="no-hide-descendants">
      <View className="-ml-3 h-6 w-6 rounded-full bg-bg" style={{ marginVertical: -1 }} />
      {/* Dashes drawn by hand: iOS draws a one-sided dashed border solid. */}
      <View className="mx-2 flex-1 flex-row justify-between overflow-hidden">
        {Array.from({ length: 28 }, (_, i) => (
          <View key={i} className="h-[2px] w-[6px] rounded-full bg-line" />
        ))}
      </View>
      <View className="-mr-3 h-6 w-6 rounded-full bg-bg" />
    </View>
  );
}
