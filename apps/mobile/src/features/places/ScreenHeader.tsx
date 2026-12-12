import { router } from 'expo-router';
import { ArrowLeftIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/design/components/IconButton';
import { Text } from '@/design/components/Text';

/** Back and a title, for screens pushed from Profile. */
export function ScreenHeader({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center px-4 pb-2 pt-2" style={{ gap: 12 }}>
      <IconButton icon={ArrowLeftIcon} label={t('common.back')} onPress={() => router.back()} />
      <Text weight="black" accessibilityRole="header" className="flex-1 text-xl">
        {title}
      </Text>
    </View>
  );
}
