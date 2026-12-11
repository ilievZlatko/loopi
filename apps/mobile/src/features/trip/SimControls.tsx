import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { GlassSurface } from '@/design/components/GlassSurface';
import { Text } from '@/design/components/Text';

import { useLiveTrip } from './live-trip';
import { SIM_SPEEDS, type SimSpeed } from './simulation';
import { setSimulation } from './tracker';

/**
 * Developer builds only: replay the trip along its route at 1×, 5× or 20×,
 * so it can be tried from anywhere. The banner says when it is simulated.
 */
export function SimControls() {
  const { t } = useTranslation();
  const speed = useLiveTrip((s) => s.simulation?.speed);
  if (!__DEV__) return null;

  const choose = (next: SimSpeed | undefined) => void setSimulation(next);
  return (
    <GlassSurface
      className="flex-row items-center rounded-full py-1.5 pl-4 pr-1.5"
      style={{ gap: 6 }}
    >
      <Text weight="bold" className="mr-1 text-[13px] text-text-muted">
        {speed ? t('trip.simulated') : t('trip.simulate')}
      </Text>
      <View className="flex-row" style={{ gap: 4 }}>
        {SIM_SPEEDS.map((s) => {
          const selected = speed === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('trip.simSpeed', { speed: s })}
              onPress={() => choose(selected ? undefined : s)}
              className={`h-8 min-w-11 items-center justify-center rounded-full px-2 ${
                selected ? 'bg-primary' : 'bg-field'
              }`}
            >
              <Text
                weight={selected ? 'extrabold' : 'semibold'}
                className={`text-[13px] ${selected ? 'text-ink' : ''}`}
              >
                {`${s}×`}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </GlassSurface>
  );
}
