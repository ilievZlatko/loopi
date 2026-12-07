import { ArrowsDownUp, MapPin, NavigationArrow } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

/**
 * The A and B fields floating over the map (screen 6). A is the rider's
 * location when we have it; place search (screen 7) comes with journey planning.
 */
export function PlaceCard({ hasLocation }: { hasLocation: boolean }) {
  const { t } = useTranslation();
  const { colors, glass, shadow } = useTheme();
  return (
    <View
      className="flex-1 flex-row items-center rounded-card p-3"
      style={[
        { backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1, gap: 10 },
        shadow,
      ]}
    >
      <View className="flex-1" style={{ gap: 8 }}>
        <Field
          label={t('plan.from')}
          value={hasLocation ? t('plan.currentLocation') : t('plan.chooseStart')}
          muted={!hasLocation}
          icon={<NavigationArrow size={18} weight="fill" color={colors.primaryText} />}
        />
        <Field
          label={t('plan.to')}
          value={t('plan.whereTo')}
          muted
          icon={<MapPin size={18} weight="fill" color={colors.text} />}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('plan.swap')}
        accessibilityState={{ disabled: true }}
        disabled
        className="h-11 w-11 items-center justify-center rounded-full bg-surface"
        style={{ borderColor: colors.line, borderWidth: 1 }}
      >
        <ArrowsDownUp size={20} color={colors.text} />
      </Pressable>
    </View>
  );
}

function Field({
  label,
  value,
  muted,
  icon,
}: {
  label: string;
  value: string;
  muted?: boolean;
  icon: React.ReactNode;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      className="h-14 flex-row items-center rounded-field bg-field px-3.5"
      style={{ gap: 10 }}
    >
      {icon}
      <View className="flex-1">
        <Text weight="bold" className="text-[11px] uppercase tracking-wide text-text-muted">
          {label}
        </Text>
        <Text
          weight="extrabold"
          numberOfLines={1}
          className={`text-base ${muted ? 'text-text-muted' : ''}`}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}
