import { SunIcon, TicketIcon, WifiSlashIcon, XIcon } from 'phosphor-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { EmptyState } from '@/design/components/EmptyState';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';
import { usePanes } from '@/features/shell/panes';
import { TicketTitle } from '@/features/tickets/MyTickets';
import { productTint, useProductText } from '@/features/tickets/ProductIcon';
import { TicketBand } from '@/features/tickets/TicketShape';
import { radius } from '@/design/tokens';
import { useMyTickets } from '@/features/tickets/queries';

import { useBrightScreen } from './brightness';
import { CountdownRing } from './CountdownRing';
import { shortCode } from './qr';
import { ticketTiming } from './timing';
import { useActiveCredentials, useFrame, useNow, useWalletStatus } from './useWallet';
import type { StoredCredential } from './wallet';

const QR_SIZE = 232;
/** The screen's padding at the sides, which the ticket sits inside. */
const SIDE = 20;

/** Screen 21: the running ticket's QR code, which changes every 30 seconds and works offline. */
export function ActiveTicket({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const credentials = useActiveCredentials();
  const { loaded, failed } = useWalletStatus();
  const tickets = useMyTickets();
  const [chosen, setChosen] = useState(0);
  const panes = usePanes();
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
        <ScrollView
          // On the open Duo the ticket fills the screen, as far from the bottom as from the side.
          contentContainerStyle={
            panes.split
              ? { gap: 14, paddingHorizontal: SIDE, paddingBottom: SIDE, flexGrow: 1 }
              : { gap: 14, paddingHorizontal: SIDE, paddingBottom: 32 }
          }
        >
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
          {panes.split ? (
            <TicketPaper
              credential={credential}
              tearAt={panes.fold - SIDE}
              // Large, as a bigger code scans more easily, with room round it in its half.
              qrSize={Math.min(panes.fold - SIDE - 140, panes.height - 360)}
              footer={<Brightness />}
            />
          ) : (
            <>
              <TicketPaper credential={credential} />
              <Brightness />
            </>
          )}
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

/**
 * The ticket as a paper card: the QR code, a perforation, then what it is and
 * how long it runs. On the open Duo it lies across the fold, which is its
 * tear line: the QR code on the left half, the details on the right.
 */
/** "Brightness is up. Works offline." */
function Brightness() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center justify-center" style={{ gap: 6 }}>
      <SunIcon size={16} color={colors.textMuted} />
      <Text weight="semibold" className="text-[13px] text-text-muted">
        {t('wallet.brightness')}
      </Text>
    </View>
  );
}

function TicketPaper({
  credential,
  tearAt,
  footer,
  qrSize = QR_SIZE,
}: {
  credential: StoredCredential;
  /**
   * Where the tear line runs across the card, from its left edge; when set,
   * the line runs down the card and the card fills the height it is given.
   */
  tearAt?: number;
  /** Shown at the bottom of the details half, when the card is torn down the middle. */
  footer?: React.ReactNode;
  /** The QR code's size, when not the usual. */
  qrSize?: number;
}) {
  const { t, i18n } = useTranslation();
  const { colors, cardShadow } = useTheme();
  const { frame, nextIn } = useFrame(credential);
  const now = useNow(1000);
  const { name } = useProductText()(credential.productCode);
  const code = useMemo(() => shortCode(credential.signed), [credential.signed]);
  const riders = credential.ticketIds.length;
  const timing = ticketTiming(credential.validFrom, credential.validUntil, now);
  const clock = (ms: number) => formatClock(new Date(ms).toISOString(), i18n.language);

  const qr = (
    <>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('wallet.qrLabel')}
        className="items-center justify-center rounded-field bg-white p-3"
        style={{ width: qrSize + 24, height: qrSize + 24 }}
      >
        {frame ? (
          <QRCode value={frame} size={qrSize} ecl="M" color="#000000" backgroundColor="#FFFFFF" />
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
    </>
  );
  const details = (
    <>
      <View className="flex-row items-center" style={{ gap: 14 }}>
        <CountdownRing size={64} stroke={5} progress={timing.progress}>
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
    </>
  );

  if (tearAt !== undefined) {
    return (
      <View className="flex-1 flex-row rounded-card bg-surface" style={cardShadow}>
        <View className="items-center justify-center px-6 py-7" style={{ width: tearAt }}>
          {qr}
        </View>
        <Perforation upright />
        <View className="flex-1">
          {/* The printed top of a paper ticket, as on My tickets. */}
          <View
            style={{
              backgroundColor: productTint(credential.productCode),
              borderTopRightRadius: radius.card,
            }}
          >
            <TicketBand
              busSize={64}
              tag={
                <View className="rounded-full bg-accent px-2.5 py-0.5">
                  <Text weight="extrabold" className="text-[11px] text-on-accent">
                    {t('tickets.activeTag')}
                  </Text>
                </View>
              }
            >
              <TicketTitle code={credential.productCode} name={name} count={riders} />
            </TicketBand>
          </View>
          <View className="flex-1 px-6 pb-6 pt-5">
            <View className="flex-1 justify-center" style={{ gap: 18 }}>
              <View className="flex-row items-center" style={{ gap: 16 }}>
                <CountdownRing size={88} stroke={10} progress={timing.progress}>
                  <Text weight="black" className="text-[22px]">
                    {timing.left.count}
                  </Text>
                </CountdownRing>
                <Text weight="black" className="flex-1 text-[24px]">
                  {t(`tickets.left.${timing.left.unit}`, { count: timing.left.count })}
                </Text>
              </View>
              <View className="flex-row" style={{ gap: 12 }}>
                <Time label={t('wallet.from')} value={clock(credential.validFrom)} />
                <Time label={t('wallet.until')} value={clock(credential.validUntil)} />
              </View>
            </View>
            {footer}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="rounded-card bg-surface" style={cardShadow}>
      <View className="items-center px-6 pb-5 pt-7">{qr}</View>
      <Perforation />
      <View className="px-6 pb-6 pt-4" style={{ gap: 16 }}>
        {details}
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

/** A dashed tear line with half circles cut from each side; down the card when `upright`. */
function Perforation({ upright = false }: { upright?: boolean }) {
  if (upright) {
    return (
      // Centred on the tear: as wide as the half circles, half into each side.
      <View
        className="-mx-3 w-6 items-center"
        // Over the band, so its notches cut into it.
        style={{ zIndex: 1 }}
        importantForAccessibility="no-hide-descendants"
      >
        <View className="-mt-3 h-6 w-6 rounded-full bg-bg" />
        <View className="my-2 flex-1 justify-between overflow-hidden">
          {Array.from({ length: 24 }, (_, i) => (
            <View key={i} className="h-[6px] w-[2px] rounded-full bg-line" />
          ))}
        </View>
        <View className="-mb-3 h-6 w-6 rounded-full bg-bg" />
      </View>
    );
  }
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
