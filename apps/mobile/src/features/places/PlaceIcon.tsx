import type { SavedPlaceKind } from '@loopi/api-client';
import {
  BarbellIcon,
  GraduationCapIcon,
  HouseIcon,
  type IconWeight,
  MapPinIcon,
} from 'phosphor-react-native';

const icons = { home: HouseIcon, school: GraduationCapIcon, gym: BarbellIcon, other: MapPinIcon };

/** The icon for a kind of saved place. */
export function PlaceIcon({
  kind,
  size = 20,
  color,
  weight = 'regular',
}: {
  kind: SavedPlaceKind;
  size?: number;
  color: string;
  weight?: IconWeight;
}) {
  const Icon = icons[kind];
  return <Icon size={size} color={color} weight={weight} />;
}
