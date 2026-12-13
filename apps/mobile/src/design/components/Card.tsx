import { View, type ViewProps } from 'react-native';

import { useTheme } from '../theme';

type Props = ViewProps & {
  /** Inner padding: none for lists of rows, which pad themselves. */
  padding?: 'none' | 'medium' | 'large';
  /** Raised (default) lifts the card off the page; flat sits on it. */
  tone?: 'raised' | 'flat';
  className?: string;
};

const paddings = { none: '', medium: 'p-4', large: 'p-5' } as const;

/** A white card (dark grey in dark) with the card radius: the app's basic surface. */
export function Card({
  padding = 'large',
  tone = 'raised',
  className = '',
  style,
  ...props
}: Props) {
  const { shadow } = useTheme();
  return (
    <View
      className={`rounded-card bg-surface ${paddings[padding]} ${className}`}
      style={[tone === 'raised' ? shadow : null, style]}
      {...props}
    />
  );
}
