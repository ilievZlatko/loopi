import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeftIcon,
  EnvelopeSimpleIcon,
  LockSimpleIcon,
  PasswordIcon,
} from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { publicApi } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Text } from '@/design/components/Text';
import { TextField } from '@/design/components/TextField';
import { AuthHeading, AuthLayout, CardLink, RoundIconButton } from '@/features/auth/AuthLayout';
import { useSessionMutation } from '@/features/auth/hooks';
import { authErrorMessage, looksLikeEmail } from '@/features/auth/messages';

/**
 * "Forgot password?": the email gets a 6-digit code, then the code and a new
 * password sign the rider in.
 */
export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [sentTo, setSentTo] = useState<string>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const reset = useSessionMutation((body: { email: string; code: string; password: string }) =>
    guardApi(() => publicApi.POST('/v1/auth/password/reset', { body })),
  );

  async function sendCode(again = false) {
    const address = (again ? sentTo : email)?.trim() ?? '';
    if (!looksLikeEmail(address)) return setProblem(t('auth.emailInvalid'));
    setProblem(null);
    setSending(true);
    try {
      await guardApi(() =>
        publicApi.POST('/v1/auth/password/forgot', { body: { email: address } }),
      );
      setSentTo(address);
      setNote(again ? t('auth.resetCodeResent') : null);
      reset.reset();
    } catch (error) {
      setProblem(authErrorMessage(t, error));
    } finally {
      setSending(false);
    }
  }

  function setNewPassword() {
    if (!/^\d{6}$/.test(code)) return setProblem(t('auth.codeFormat'));
    if ([...password].length < 8) return setProblem(t('auth.passwordTooShort'));
    setProblem(null);
    reset.mutate({ email: sentTo!, code, password });
  }

  const back = (
    <RoundIconButton
      icon={ArrowLeftIcon}
      label={t('auth.backToSignIn')}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))}
    />
  );

  return (
    <AuthLayout
      leading={back}
      card={
        sentTo === undefined ? (
          <>
            <AuthHeading title={t('auth.resetTitle')} subtitle={t('auth.resetSubtitle')} />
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
              returnKeyType="send"
              editable={!sending}
              onSubmitEditing={() => void sendCode()}
            />
            <View className="mt-4">
              <Button
                label={t('auth.sendCode')}
                loading={sending}
                onPress={() => void sendCode()}
              />
            </View>
            <ErrorText message={problem} />
          </>
        ) : (
          <>
            <AuthHeading
              title={t('auth.resetTitle')}
              subtitle={t('auth.resetCodeSent', { email: sentTo })}
            />
            <View style={{ gap: 12 }}>
              <TextField
                icon={PasswordIcon}
                label={t('auth.codeLabel')}
                placeholder={t('auth.codeHint')}
                value={code}
                onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
                editable={!reset.isPending}
              />
              <TextField
                icon={LockSimpleIcon}
                label={t('auth.newPasswordHint')}
                value={password}
                onChangeText={setPassword}
                secret
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                maxLength={128}
                returnKeyType="go"
                editable={!reset.isPending}
                onSubmitEditing={setNewPassword}
              />
            </View>
            <Text className="mb-4 ml-1 mt-2 text-[13px] text-text-muted">
              {t('auth.passwordRule')}
            </Text>
            <Button
              label={t('auth.setNewPassword')}
              loading={reset.isPending}
              onPress={setNewPassword}
            />
            <ErrorText message={problem ?? reset.message} />
            {note ? <Text className="mt-4 text-[13px] text-text-muted">{note}</Text> : null}
            <View className="mt-3 flex-row justify-between">
              <CardLink label={t('auth.resendCode')} onPress={() => void sendCode(true)} />
              <CardLink
                label={t('auth.useAnotherEmail')}
                onPress={() => {
                  setSentTo(undefined);
                  setCode('');
                  setNote(null);
                  setProblem(null);
                }}
              />
            </View>
          </>
        )
      }
    />
  );
}
