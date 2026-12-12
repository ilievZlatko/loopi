import { router } from 'expo-router';
import { EnvelopeSimpleIcon, LockSimpleIcon, UserIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { publicApi } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { apiLocale } from '@/core/locale';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Text } from '@/design/components/Text';
import { TextField, type TextFieldRef } from '@/design/components/TextField';
import { AuthHeading, AuthLayout, ProviderButtons, SwitchLink } from '@/features/auth/AuthLayout';
import {
  useAvailableProviders,
  shownProviders,
  useProviderSignIn,
  useSessionMutation,
} from '@/features/auth/hooks';
import { looksLikeEmail } from '@/features/auth/messages';

/** Screen 4b: create an account. The name is optional. */
export default function CreateAccountScreen() {
  const { t, i18n } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const emailRef = useRef<TextFieldRef>(null);
  const passwordRef = useRef<TextFieldRef>(null);
  const providers = useAvailableProviders();
  const provider = useProviderSignIn(providers);
  const register = useSessionMutation(
    (body: { email: string; password: string; display_name?: string; locale: 'en' | 'bg' }) =>
      guardApi(() => publicApi.POST('/v1/auth/register', { body })),
  );

  function submit() {
    if (!looksLikeEmail(email)) return setProblem(t('auth.emailInvalid'));
    if ([...password].length < 8) return setProblem(t('auth.passwordTooShort'));
    setProblem(null);
    register.mutate({
      email: email.trim(),
      password,
      display_name: name.trim() || undefined,
      locale: apiLocale(i18n.language),
    });
  }

  const busy = register.isPending || provider.busy !== undefined;
  return (
    <AuthLayout
      card={
        <>
          <AuthHeading title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')} />
          <View style={{ gap: 12 }}>
            <TextField
              icon={UserIcon}
              label={t('auth.nameLabel')}
              placeholder={t('auth.nameHint')}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={100}
              returnKeyType="next"
              editable={!busy}
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            <TextField
              ref={emailRef}
              icon={EnvelopeSimpleIcon}
              label={t('auth.emailHint')}
              placeholder={t('auth.emailExample')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="username"
              returnKeyType="next"
              editable={!busy}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <TextField
              ref={passwordRef}
              icon={LockSimpleIcon}
              label={t('auth.passwordHint')}
              value={password}
              onChangeText={setPassword}
              secret
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              maxLength={128}
              returnKeyType="go"
              editable={!busy}
              onSubmitEditing={submit}
            />
          </View>
          <Text className="mb-4 ml-1 mt-2 text-[13px] text-text-muted">
            {t('auth.passwordRule')}
          </Text>
          <Button
            label={t('auth.createAccount')}
            loading={register.isPending}
            disabled={busy}
            onPress={submit}
          />
          <ErrorText message={problem ?? register.message ?? provider.error} />
        </>
      }
      belowCard={
        <ProviderButtons
          label={t('auth.orSignUpWith')}
          providers={shownProviders}
          busy={provider.busy}
          onPress={(p) => void provider.signIn(p)}
        />
      }
      bottom={
        <SwitchLink
          text={t('auth.haveAccount')}
          link={t('auth.signIn')}
          onPress={() => router.replace('/sign-in')}
        />
      }
    />
  );
}
