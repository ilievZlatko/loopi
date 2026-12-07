import type { Icon } from 'phosphor-react-native';
import { View } from 'react-native';

import { useTheme } from '../theme';
import { Text } from './Text';

/** A centred Duotone icon, a title and a line of text. */
export function EmptyState({
  icon: StateIcon,
  title,
  body,
}: {
  icon: Icon;
  title: string;
  body: string;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-1 items-center justify-center px-10">
      <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-soft">
        <StateIcon size={40} weight="duotone" color={colors.primaryText} />
      </View>
      <Text weight="black" accessibilityRole="header" className="mt-5 text-center text-xl">
        {title}
      </Text>
      <Text className="mt-2 text-center text-[15px] leading-[21px] text-text-muted">{body}</Text>
    </View>
  );
}
