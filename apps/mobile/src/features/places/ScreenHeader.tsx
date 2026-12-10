import { router } from 'expo-router';
import { ArrowLeftIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

/** Back and a title, for screens pushed from Profile. */
export function ScreenHeader({ title }: { title: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center px-4 pb-2 pt-2" style={{ gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={() => router.back()}
        className="h-11 w-11 items-center justify-center rounded-full bg-field"
      >
        <ArrowLeftIcon size={22} color={colors.text} />
      </Pressable>
      <Text weight="black" accessibilityRole="header" className="flex-1 text-xl">
        {title}
      </Text>
    </View>
  );
}
