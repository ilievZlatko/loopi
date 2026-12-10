import type { User } from '@loopi/api-client';
import { Image, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { initials } from '@/features/shell/initials';

import { useMyPhoto } from './photo';

/** The rider's photo, or their initials on lavender without one. */
export function Avatar({ user, size }: { user: User; size: number }) {
  const photo = useMyPhoto(user);
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-primary"
      style={{ width: size, height: size }}
    >
      {photo.data ? (
        <Image
          source={{ uri: photo.data }}
          style={{ width: size, height: size }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text weight="black" className="text-ink" style={{ fontSize: size / 3 }}>
          {initials(user.display_name, user.email)}
        </Text>
      )}
    </View>
  );
}
