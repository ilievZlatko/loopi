import type { Icon } from 'phosphor-react-native';
import { type ComponentRef, forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';
import { Eye, EyeSlash } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../theme';
import { Text, fontFor } from './Text';

const inputFont = fontFor('regular');

type Props = TextInputProps & {
  icon: Icon;
  /** A small name above the text that stays while the rider types; read out as the field's name. */
  label?: string;
  /** Shown while the field is empty; read out as its name when there is no label. */
  placeholder?: string;
  /** Adds the eye button that shows or hides the text. */
  secret?: boolean;
  invalid?: boolean;
};

/** A filled field with an icon, as in the designs. */
/** What a ref to a TextField holds; it can `focus()`. */
export type TextFieldRef = ComponentRef<typeof TextInput>;

export const TextField = forwardRef<TextFieldRef, Props>(function TextField(
  {
    icon: FieldIcon,
    label,
    placeholder,
    secret = false,
    invalid = false,
    editable = true,
    ...props
  },
  ref,
) {
  const input = useRef<TextFieldRef>(null);
  useImperativeHandle(ref, () => input.current as TextFieldRef);
  const { t } = useTranslation();
  const { colors, scheme, glassControl } = useTheme();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const field = (
    <TextInput
      ref={input}
      accessibilityLabel={label ?? placeholder}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      secureTextEntry={secret && hidden}
      editable={editable}
      autoCorrect={false}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      className={`${label ? 'p-0' : 'ml-3 h-full flex-1'} ${inputFont.className} text-[15px] text-text`}
      {...props}
    />
  );
  return (
    <Pressable
      accessible={false}
      onPress={() => input.current?.focus()}
      className={`h-14 flex-row items-center rounded-field bg-field px-4 ${
        invalid
          ? 'border border-danger'
          : focused
            ? 'border border-primary-text'
            : 'border border-transparent'
      } ${editable ? '' : 'opacity-60'}`}
      // On the brand screens the field is see-through, like the card it sits on.
      style={scheme === 'brand' ? { backgroundColor: glassControl } : undefined}
    >
      <FieldIcon size={20} color={colors.textMuted} />
      {label ? (
        <View className="ml-3 flex-1 justify-center">
          <Text
            weight="semibold"
            className="text-[11px] uppercase tracking-wide text-text-muted"
            importantForAccessibility="no"
            accessibilityElementsHidden
          >
            {label}
          </Text>
          {field}
        </View>
      ) : (
        field
      )}
      {secret ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hidden ? t('auth.showPassword') : t('auth.hidePassword')}
          hitSlop={12}
          onPress={() => setHidden((value) => !value)}
          className="ml-2 h-11 w-11 items-center justify-center"
        >
          {hidden ? (
            <Eye size={20} color={colors.textMuted} />
          ) : (
            <EyeSlash size={20} color={colors.textMuted} />
          )}
        </Pressable>
      ) : null}
    </Pressable>
  );
});
