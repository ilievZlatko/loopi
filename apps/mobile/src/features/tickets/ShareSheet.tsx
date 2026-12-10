import type { CreatedTransfer, Transfer } from '@loopi/api-client';
import { ArrowCounterClockwiseIcon, XIcon } from 'phosphor-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';

import { ProductGlyph, useProductText } from './ProductIcon';
import { useMyTickets } from './queries';
import { RidersStepper } from './RidersStepper';
import { spacedCode, usePendingTransfers, useRevoke, useShare } from './sharing';
import { formatTicketDate, sortWallet } from './tickets';

const QR_SIZE = 184;

/**
 * Share with friends (screen 22): pick how many of a purchase's ready
 * tickets to share, then show the claim QR, the short code and a link to
 * send. Below, the purchase's shares still waiting, each with Revoke.
 */
export function ShareSheet({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const tickets = useMyTickets();
  const pending = usePendingTransfers();
  const share = useShare();
  const [count, setCount] = useState(1);
  const [created, setCreated] = useState<CreatedTransfer>();

  const stack = useMemo(
    () => sortWallet(tickets.data ?? []).ready.find((s) => s.orderId === orderId),
    [tickets.data, orderId],
  );
  const { name } = useProductText()(stack?.productCode ?? '');
  const ready = stack?.tickets.length ?? 0;
  const waiting = (pending.data ?? []).filter((x) => x.order_id === orderId);
  const failure =
    share.error instanceof ApiException ? share.error.code : share.error ? 'unknown' : '';

  if (tickets.isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerClassName="px-5 pb-10 pt-5" contentContainerStyle={{ gap: 18 }}>
      <View className="flex-row items-start" style={{ gap: 12 }}>
        <View className="flex-1">
          <Text weight="black" accessibilityRole="header" className="text-2xl">
            {t('share.title')}
          </Text>
          {stack ? (
            <View className="mt-1 flex-row items-center" style={{ gap: 6 }}>
              <ProductGlyph code={stack.productCode} size={16} color={colors.textMuted} />
              <Text weight="semibold" className="text-[14px] text-text-muted">
                {t('share.readyCount', { name, count: ready })}
              </Text>
            </View>
          ) : null}
        </View>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          hitSlop={8}
          className="h-10 w-10 items-center justify-center rounded-full bg-field"
        >
          <XIcon size={18} color={colors.text} />
        </Pressable>
      </View>

      {created ? (
        <ClaimCard created={created} name={name} onDone={() => setCreated(undefined)} />
      ) : ready > 0 ? (
        <View className="rounded-card bg-surface p-5" style={{ gap: 14 }}>
          <Text weight="extrabold" className="text-[17px]">
            {t('share.howMany')}
          </Text>
          <RidersStepper value={Math.min(count, ready)} onChange={setCount} max={ready} />
          <Text className="text-[14px] text-text-muted">
            {t('share.youKeep', { count: ready - Math.min(count, ready) })}
          </Text>
          {failure ? (
            <Text weight="semibold" accessibilityRole="alert" className="text-[13px] text-danger">
              {t(`share.error.${failure}`, { defaultValue: t('share.error.unknown') })}
            </Text>
          ) : null}
          <Button
            label={t('share.create', { count: Math.min(count, ready) })}
            loading={share.isPending}
            onPress={() =>
              share.mutate(
                { ticketId: stack!.tickets[0]!.id, count: Math.min(count, ready) },
                { onSuccess: (res) => setCreated(res) },
              )
            }
          />
        </View>
      ) : (
        <Text className="text-[15px] text-text-muted">{t('share.noneReady')}</Text>
      )}

      {waiting.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text weight="semibold" className="text-[13px] uppercase tracking-wide text-text-muted">
            {t('share.waitingTitle')}
          </Text>
          {waiting.map((transfer) => (
            <WaitingRow key={transfer.id} transfer={transfer} />
          ))}
          <Text className="text-[13px] text-text-muted">{t('share.revokeHint')}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

/** The claim QR, the code to read out, and the link to send (screen 22). */
function ClaimCard({
  created,
  name,
  onDone,
}: {
  created: CreatedTransfer;
  name: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const count = created.transfer.ticket_count;
  const send = () =>
    void Share.share({
      message: t('share.message', {
        name,
        count,
        code: spacedCode(created.code),
        link: created.link,
      }),
    });

  return (
    <View className="rounded-card bg-surface p-5" style={{ gap: 14 }}>
      <View className="items-center">
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('share.qrLabel')}
          className="items-center justify-center rounded-field bg-white p-3"
        >
          <QRCode
            value={created.link}
            size={QR_SIZE}
            ecl="M"
            color="#000000"
            backgroundColor="#FFFFFF"
          />
        </View>
        <Text weight="semibold" className="mt-4 text-[14px] text-text-muted">
          {t('share.orType')}
        </Text>
        <Text
          weight="black"
          selectable
          accessibilityLabel={created.code.split('').join(' ')}
          className="mt-1 text-[34px] tracking-[4px]"
        >
          {spacedCode(created.code)}
        </Text>
        <Text weight="semibold" className="mt-1 text-[13px] text-text-muted">
          {t('share.worksOnce', { count })}
        </Text>
      </View>
      <Button label={t('share.sendLink')} onPress={send} />
      <Button label={t('share.done')} variant="quiet" onPress={onDone} />
    </View>
  );
}

/** One share waiting for a friend: when it was made, until when, and Revoke. */
function WaitingRow({ transfer }: { transfer: Transfer }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const revoke = useRevoke();
  const time = (iso: string) =>
    `${formatTicketDate(iso, i18n.language)}, ${formatClock(iso, i18n.language)}`;
  const confirm = () =>
    Alert.alert(
      t('share.revokeTitle', { count: transfer.ticket_count }),
      t('share.revokeBody', { count: transfer.ticket_count }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('share.revoke'),
          style: 'destructive',
          onPress: () => revoke.mutate(transfer.id),
        },
      ],
    );

  return (
    <View className="flex-row items-center rounded-card bg-surface px-4 py-3" style={{ gap: 12 }}>
      <View className="flex-1">
        <Text weight="extrabold" className="text-[15px]">
          {t('share.waitingCount', { count: transfer.ticket_count })}
        </Text>
        <Text className="mt-0.5 text-[13px] text-text-muted">
          {t('share.sharedAt', { time: time(transfer.created_at) })}
        </Text>
        <Text className="text-[13px] text-text-muted">
          {t('share.claimUntil', { time: time(transfer.expires_at) })}
        </Text>
      </View>
      <Pressable
        onPress={confirm}
        disabled={revoke.isPending}
        accessibilityRole="button"
        accessibilityLabel={t('share.revoke')}
        className="h-10 flex-row items-center rounded-full bg-field px-4"
        style={{ gap: 6 }}
      >
        {revoke.isPending ? (
          <ActivityIndicator color={colors.text} />
        ) : (
          <ArrowCounterClockwiseIcon size={16} color={colors.text} />
        )}
        <Text weight="semibold" className="text-[14px]">
          {t('share.revoke')}
        </Text>
      </Pressable>
    </View>
  );
}
