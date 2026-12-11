import { router, usePathname } from 'expo-router';
import { PersonSimpleWalkIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { useReduceMotion } from '@/core/preferences';
import { FrostedBackdrop } from '@/design/components/Frosted';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { LineBadge } from '@/features/plan/LineBadge';
import { useStepText } from '@/features/plan/TripCard';
import { useBarFrame, useTabBarSpace } from '@/features/shell/TabBar';
import { BAR_MAX_WIDTH } from '@/features/shell/tab-layout';
import { PILL_HEIGHT, TRIP_BAR_HEIGHT, usePillShown } from '@/features/wallet/pill';

import { useTripProgress } from './useTrip';

/**
 * The running trip on the tabs other than Plan, which shows it in full:
 * what to do now and the next stop. Sits above the ticket pill; a tap goes
 * back to the trip on the map.
 */
export function TripBar() {
  const progress = useTripProgress();
  const onPlan = usePathname() === '/';
  if (!progress || onPlan) return null;
  return <Bar progress={progress} />;
}

function Bar({ progress }: { progress: NonNullable<ReturnType<typeof useTripProgress>> }) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const tabSpace = useTabBarSpace();
  const frame = useBarFrame();
  const reduceMotion = useReduceMotion();
  const pill = usePillShown();
  const { step, title, detail } = useStepText(
    progress.journey,
    progress.toLabel,
    progress.now,
    progress.next,
    progress.located,
  );
  const bottom = tabSpace + (pill ? PILL_HEIGHT + 8 : 0);

  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInDown.duration(220)}
      exiting={reduceMotion ? undefined : FadeOutDown.duration(180)}
      pointerEvents="box-none"
      style={[frame, { bottom }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${detail}`}
        accessibilityHint={t('trip.barHint')}
        onPress={() => router.navigate('/')}
        className="w-full flex-row items-center rounded-full px-2 active:opacity-90"
        style={[shadow, { height: TRIP_BAR_HEIGHT, gap: 10, maxWidth: BAR_MAX_WIDTH }]}
      >
        {/* Frosted like the ticket pill and tab bar. */}
        <FrostedBackdrop radius={999} />
        <View className="h-10 min-w-10 items-center justify-center">
          {step.kind === 'board' || step.kind === 'ride' ? (
            <LineBadge leg={step.leg} />
          ) : (
            <PersonSimpleWalkIcon size={22} weight="bold" color={colors.text} />
          )}
        </View>
        <View className="flex-1 pr-3">
          <Text weight="extrabold" numberOfLines={1} className="text-[15px]">
            {title}
          </Text>
          <Text weight="semibold" numberOfLines={1} className="text-[13px] text-text-muted">
            {detail}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
