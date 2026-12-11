import type { Icon } from 'phosphor-react-native';
import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandBackground, BrandCard } from '@/design/components/BrandBackground';
import { BusLogo, Lockup, Wordmark } from '@/design/components/BusLogo';
import { AppleMark, GoogleMark } from '@/design/components/ProviderMarks';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { useTranslation } from 'react-i18next';

import { usePanes } from '@/features/shell/panes';

import type { Provider } from './providers';

/** The logo row's height and the gap above it. */
const HEADER_SPACE = 56 + 18;

/**
 * The sign-in screens' layout on the brand background: the logo at the top,
 * the bottom links at the foot, and the frosted card with what goes under it
 * (the Apple and Google buttons) centred on the screen between them. The
 * space kept above and below is the same, the taller of the two ends, so the
 * middle stays centred. It all scrolls when the keyboard needs room.
 */
export function AuthLayout({
  card,
  belowCard,
  bottom,
  leading,
}: {
  card: ReactNode;
  belowCard?: ReactNode;
  bottom?: ReactNode;
  /** A round button left of the logo, such as Back. */
  leading?: ReactNode;
}) {
  const [bottomHeight, setBottomHeight] = useState(0);
  const panes = usePanes();
  if (panes.split) {
    return (
      <SplitAuthLayout
        fold={panes.fold}
        card={card}
        belowCard={belowCard}
        bottom={bottom}
        leading={leading}
      />
    );
  }
  const space = Math.max(HEADER_SPACE, bottomHeight) + 20;
  return (
    <BrandBackground>
      <SafeAreaView className="flex-1">
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerClassName="flex-grow items-center px-6"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View className="w-full max-w-[440px] flex-1">
              <View className="absolute inset-x-0 top-[18px] h-14 items-center justify-center">
                <Lockup />
                {leading ? <View className="absolute left-0">{leading}</View> : null}
              </View>
              <View
                className="flex-1 justify-center"
                style={{ paddingTop: space, paddingBottom: space }}
              >
                <BrandCard>{card}</BrandCard>
                {belowCard ? <View className="mt-6">{belowCard}</View> : null}
              </View>
              {bottom ? (
                <View
                  className="absolute inset-x-0 bottom-0 pb-5"
                  onLayout={(e) => setBottomHeight(e.nativeEvent.layout.height)}
                >
                  {bottom}
                </View>
              ) : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </BrandBackground>
  );
}

/**
 * The open Duo (scope, section 7.2): the bus, the wordmark and the tagline on
 * the left half, the card and what goes with it on the right, which scrolls
 * clear of the keyboard. Nothing sits on the fold.
 */
function SplitAuthLayout({
  fold,
  card,
  belowCard,
  bottom,
  leading,
}: {
  fold: number;
  card: ReactNode;
  belowCard?: ReactNode;
  bottom?: ReactNode;
  leading?: ReactNode;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <BrandBackground>
      <SafeAreaView className="flex-1 flex-row">
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Loopi. ${t('tagline')}`}
          className="items-center justify-center"
          style={{ width: fold }}
        >
          <BusLogo size={150} />
          <Wordmark fontSize={64} />
          <Text className="mt-2 text-[20px]" style={{ color: colors.logo }}>
            {t('tagline')}
          </Text>
        </View>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerClassName="flex-grow items-center justify-center px-6 py-8"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View className="w-full max-w-[354px]">
              {leading ? <View className="mb-3 self-start">{leading}</View> : null}
              <BrandCard>{card}</BrandCard>
              {belowCard ? <View className="mt-4">{belowCard}</View> : null}
              {bottom ? <View className="mt-6">{bottom}</View> : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </BrandBackground>
  );
}

/** The card's title and the line under it. */
export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View className="mb-5">
      <Text weight="black" accessibilityRole="header" className="text-[28px] leading-[34px]">
        {title}
      </Text>
      <Text className="mt-1 text-[15px] leading-[21px] text-text-muted">{subtitle}</Text>
    </View>
  );
}

/** A small text button inside the card, such as "Forgot password?". */
export function CardLink({
  label,
  onPress,
  align = 'left',
}: {
  label: string;
  onPress: () => void;
  align?: 'left' | 'center';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={8}
      className={`min-h-10 justify-center ${align === 'center' ? 'self-center' : 'self-start'}`}
    >
      <Text weight="bold" className="text-sm text-text-muted">
        {label}
      </Text>
    </Pressable>
  );
}

/** A round frosted icon button on the gradient: Back or Close. */
export function RoundIconButton({
  icon: ButtonIcon,
  label,
  onPress,
}: {
  icon: Icon;
  label: string;
  onPress: () => void;
}) {
  const { glass, colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full"
      style={{ backgroundColor: glass.fill }}
    >
      <ButtonIcon size={20} color={colors.logo} />
    </Pressable>
  );
}

/** "or sign in with" and the round Apple and Google buttons. */
export function ProviderButtons({
  label,
  providers,
  busy,
  onPress,
}: {
  label: string;
  providers: Provider[];
  busy?: Provider;
  onPress: (provider: Provider) => void;
}) {
  const { t } = useTranslation();
  const { glass, shadow, colors } = useTheme();
  if (providers.length === 0) return null;
  return (
    <View className="items-center">
      <Text weight="semibold" className="text-[13px]" style={{ color: colors.logo, opacity: 0.75 }}>
        {label}
      </Text>
      <View className="mt-3.5 flex-row" style={{ gap: 20 }}>
        {providers.map((provider) => (
          <Pressable
            key={provider}
            accessibilityRole="button"
            accessibilityLabel={
              provider === 'apple' ? t('auth.continueWithApple') : t('auth.continueWithGoogle')
            }
            accessibilityState={{ busy: busy === provider, disabled: busy !== undefined }}
            disabled={busy !== undefined}
            onPress={() => onPress(provider)}
            className="h-16 w-16 items-center justify-center rounded-full"
            style={[
              { backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1 },
              shadow,
            ]}
          >
            {busy === provider ? (
              <ActivityIndicator color={colors.text} />
            ) : provider === 'apple' ? (
              <AppleMark />
            ) : (
              <GoogleMark />
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** "New to Loopi? Create account": a line of text and a link, on the gradient. */
export function SwitchLink({
  text,
  link,
  onPress,
}: {
  text: string;
  link: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${text} ${link}`}
      onPress={onPress}
      className="flex-row items-center justify-center self-center rounded-xl px-2 py-2.5"
    >
      <Text className="text-[15px]" style={{ color: colors.logo, opacity: 0.8 }}>
        {text}{' '}
      </Text>
      <Text weight="bold" className="text-base underline" style={{ color: colors.logo }}>
        {link}
      </Text>
    </Pressable>
  );
}

/** A plain text link on the gradient, such as "Continue as guest". */
export function PlainLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-11 items-center justify-center self-center px-3"
    >
      <Text weight="bold" className="text-sm" style={{ color: colors.logo, opacity: 0.8 }}>
        {label}
      </Text>
    </Pressable>
  );
}
