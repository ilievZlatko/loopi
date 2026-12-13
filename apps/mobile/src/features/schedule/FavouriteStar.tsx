import * as Haptics from 'expo-haptics';
import { StarIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { useTheme } from '@/design/theme';
import { askToSignIn } from '@/features/auth/sign-in-prompt';

import { type FavouriteKind, useFavourites, useToggleFavourite } from './favourites';

/**
 * The favourite star on a line (14) or stop (15). Filled and in the accent
 * colour when starred, an outline otherwise: the shape tells them apart
 * without colour. Guests see the outline; tapping it asks them to sign in.
 */
export function FavouriteStar({
  kind,
  id,
  name,
  tone = 'field',
}: {
  kind: FavouriteKind;
  id: string;
  /** Read out with the button: "Line 7", "Opera". */
  name: string;
  tone?: 'field' | 'glass';
}) {
  const { t } = useTranslation();
  const { colors, glassControl } = useTheme();
  const { signedIn, favourites } = useFavourites();
  const toggle = useToggleFavourite();
  const on = signedIn && favourites[kind].includes(id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(on ? 'schedule.unfavourite' : 'schedule.favourite', { name })}
      accessibilityState={{ selected: on }}
      hitSlop={8}
      onPress={() => {
        if (!signedIn) {
          askToSignIn('favourite');
          return;
        }
        void Haptics.selectionAsync();
        toggle.mutate({ kind, id, on: !on });
      }}
      className={`h-10 w-10 items-center justify-center rounded-full active:opacity-70 ${
        tone === 'field' ? 'bg-field' : ''
      }`}
      style={tone === 'glass' ? { backgroundColor: glassControl } : undefined}
    >
      <StarIcon
        size={20}
        weight={on ? 'fill' : 'regular'}
        color={on ? colors.primaryText : colors.text}
      />
    </Pressable>
  );
}
