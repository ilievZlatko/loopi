import { NavigationArrowIcon, PathIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/design/components/Button';
import { FrostedSurface } from '@/design/components/Frosted';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { radius } from '@/design/tokens';
import { useTrip } from '@/features/plan/trip-store';

import { dismissOffRoute } from './live-trip';

/**
 * Under the trip card when the rider has been off the route for a minute
 * (scope 6.5): how far away they are, New route (from here, to the same
 * B) and Keep going, which stops asking until they're back on the route.
 */
export function OffRouteCard({ meters }: { meters: number }) {
  const { t } = useTranslation();
  const { colors, glassControl } = useTheme();
  return (
    <FrostedSurface radius={radius.card} className="px-4 py-3" style={{ gap: 10 }}>
      <View className="flex-row items-center" style={{ gap: 12 }} accessible>
        <View className="h-10 w-10 items-center justify-center rounded-tile bg-primary-soft">
          <NavigationArrowIcon size={22} weight="duotone" color={colors.primaryText} />
        </View>
        <View className="flex-1">
          <Text weight="extrabold" accessibilityRole="header" className="text-[16px]">
            {t('trip.offRouteTitle')}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {t('trip.offRouteBody', { meters })}
          </Text>
        </View>
      </View>
      <View className="flex-row" style={{ gap: 8 }}>
        <Button
          label={t('trip.newRoute')}
          icon={PathIcon}
          size="medium"
          className="flex-1"
          onPress={() => useTrip.getState().replanFromHere(Date.now())}
        />
        <Button
          label={t('trip.keepGoing')}
          variant="quiet"
          size="medium"
          className="flex-1"
          style={{ backgroundColor: glassControl }}
          onPress={dismissOffRoute}
        />
      </View>
    </FrostedSurface>
  );
}
