import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme';
import { Text } from './Text';

// "Bus buddy": a front-view bus with the windscreen, lights and smile cut
// out. Paths from the Figma components "Logo/Bus · Light" and "· Dark" on a
// 256-unit grid.
const busPaths = [
  'M38 106C38 100.477 33.5228 96 28 96C22.4772 96 18 100.477 18 106V130C18 135.523 22.4772 140 28 140C33.5228 140 38 135.523 38 130V106Z',
  'M238 106C238 100.477 233.523 96 228 96C222.477 96 218 100.477 218 106V130C218 135.523 222.477 140 228 140C233.523 140 238 135.523 238 130V106Z',
  'M86 196H78C69.1634 196 62 203.163 62 212V224C62 232.837 69.1634 240 78 240H86C94.8366 240 102 232.837 102 224V212C102 203.163 94.8366 196 86 196Z',
  'M178 196H170C161.163 196 154 203.163 154 212V224C154 232.837 161.163 240 170 240H178C186.837 240 194 232.837 194 224V212C194 203.163 186.837 196 178 196Z',
  'M156 16C193.555 16 224 46.4446 224 84V152C224 189.555 193.555 220 156 220H100C62.4446 220 32 189.555 32 152V84C32 46.4446 62.4446 16 100 16H156ZM147.763 180.707C145.944 178.629 142.785 178.419 140.707 180.237C135.981 184.372 131.771 186 128 186C124.229 186 120.019 184.372 115.293 180.237C113.215 178.419 110.056 178.629 108.237 180.707C106.419 182.785 106.629 185.944 108.707 187.763C114.648 192.961 121.105 196 128 196C134.895 196 141.352 192.961 147.293 187.763C149.371 185.944 149.581 182.785 147.763 180.707ZM86 152C76.0589 152 68 160.059 68 170C68 179.941 76.0589 188 86 188C95.9411 188 104 179.941 104 170C104 160.059 95.9411 152 86 152ZM170 152C160.059 152 152 160.059 152 170C152 179.941 160.059 188 170 188C179.941 188 188 179.941 188 170C188 160.059 179.941 152 170 152ZM90 48C72.3269 48 58 62.3269 58 80V100C58 117.673 72.3269 132 90 132H166C183.673 132 198 117.673 198 100V80C198 62.3269 183.673 48 166 48H90Z',
];

export function BusLogo({ size = 150, color }: { size?: number; color?: string }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessible={false}>
      {busPaths.map((d) => (
        <Path key={d.slice(0, 24)} d={d} fill={color ?? colors.logo} fillRule="evenodd" />
      ))}
    </Svg>
  );
}

/** The plain "loopi" wordmark: Nunito Black, rounded and playful. The only Nunito left in the app. */
export function Wordmark({ fontSize = 64 }: { fontSize?: number }) {
  const { colors } = useTheme();
  return (
    <Text
      accessibilityLabel="Loopi"
      weight="wordmark"
      style={{
        fontSize,
        lineHeight: fontSize * 1.1,
        letterSpacing: -0.02 * fontSize,
        color: colors.logo,
      }}
    >
      loopi
    </Text>
  );
}

/** The bus and the wordmark side by side, as on the sign-in screens. */
export function Lockup({ height = 56 }: { height?: number }) {
  return (
    <View
      accessible
      accessibilityLabel="Loopi"
      accessibilityRole="image"
      className="flex-row items-center"
      style={{ gap: height * 0.18 }}
    >
      <BusLogo size={height * 0.8} />
      <Wordmark fontSize={height * 0.73} />
    </View>
  );
}
