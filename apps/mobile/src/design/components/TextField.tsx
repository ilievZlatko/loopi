import type { Icon } from 'phosphor-react-native';
import { type ComponentRef, forwardRef, useState } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';
import { Eye, EyeSlash } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../theme';
import { fontFor } from './Text';

const inputFont = fontFor('regular');

type Props = TextInputProps & {
  icon: Icon;
  /** Shown inside the field and read out as its name. */
  placeholder: string;
  /** Adds the eye button that shows or hides the text. */
  secret?: boolean;
  invalid?: boolean;
};

/** A filled field with an icon, as in the designs. */
/** What a ref to a TextField holds; it can `focus()`. */
export type TextFieldRef = ComponentRef<typeof TextInput>;

export const TextField = forwardRef<TextFieldRef, Props>(function TextField(
  { icon: FieldIcon, placeholder, secret = false, invalid = false, editable = true, ...props },
  ref,
) {
  const { t } = useTranslation();
  const { colors, scheme, glassControl } = useTheme();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View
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
      <TextInput
        ref={ref}
        accessibilityLabel={placeholder}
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
        className={`ml-3 h-full flex-1 ${inputFont.className} text-[15px] text-text`}
        {...props}
      />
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
    </View>
  );
});
