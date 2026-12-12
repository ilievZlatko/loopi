import { router } from 'expo-router';
import { EnvelopeSimpleIcon, LockSimpleIcon } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { publicApi, session } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { TextField, type TextFieldRef } from '@/design/components/TextField';
import {
  AuthHeading,
  AuthLayout,
  CardLink,
  PlainLink,
  ProviderButtons,
  SwitchLink,
} from '@/features/auth/AuthLayout';
import {
  useAvailableProviders,
  shownProviders,
  useProviderSignIn,
  useSessionMutation,
} from '@/features/auth/hooks';
import { looksLikeEmail } from '@/features/auth/messages';

/** Screen 4: sign in with an email and a password, Apple or Google. */
export default function SignInScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const passwordRef = useRef<TextFieldRef>(null);
  const providers = useAvailableProviders();
  const provider = useProviderSignIn(providers);
  const signIn = useSessionMutation((input: { email: string; password: string }) =>
    guardApi(() => publicApi.POST('/v1/auth/login', { body: input })),
  );

  function submit() {
    if (!looksLikeEmail(email)) return setProblem(t('auth.emailInvalid'));
    if (!password) return setProblem(t('auth.passwordRequired'));
    setProblem(null);
    signIn.mutate({ email: email.trim(), password });
  }

  const busy = signIn.isPending || provider.busy !== undefined;
  return (
    <AuthLayout
      card={
        <>
          <AuthHeading title={t('auth.signInTitle')} subtitle={t('auth.signInSubtitle')} />
          <View style={{ gap: 12 }}>
            <TextField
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
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              editable={!busy}
              onSubmitEditing={submit}
            />
          </View>
          <View className="mb-4 mt-2">
            <CardLink
              label={t('auth.forgotPassword')}
              onPress={() => router.push({ pathname: '/forgot-password', params: { email } })}
            />
          </View>
          <Button
            label={t('auth.signIn')}
            loading={signIn.isPending}
            disabled={busy}
            onPress={submit}
          />
          <ErrorText message={problem ?? signIn.message ?? provider.error} />
        </>
      }
      belowCard={
        <ProviderButtons
          label={t('auth.orSignInWith')}
          providers={shownProviders}
          busy={provider.busy}
          onPress={(p) => void provider.signIn(p)}
        />
      }
      bottom={
        <View>
          <SwitchLink
            text={t('auth.newToLoopi')}
            link={t('auth.createAccount')}
            onPress={() => router.replace('/create-account')}
          />
          <PlainLink label={t('auth.continueAsGuest')} onPress={() => session.continueAsGuest()} />
        </View>
      }
    />
  );
}
