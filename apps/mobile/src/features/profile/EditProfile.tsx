import { UserIcon, XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { useSession } from '@/core/api/api';
import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Text } from '@/design/components/Text';
import { TextField } from '@/design/components/TextField';
import { useTheme } from '@/design/theme';

import { cleanName, useUpdateName } from './account';

/** Edit profile: the rider's name. The photo comes with its own change. */
export function EditProfile({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useSession();
  const [name, setName] = useState(user?.display_name ?? '');
  const update = useUpdateName();
  const unchanged = cleanName(name) === (user?.display_name ?? null);
  const error =
    update.error instanceof ApiException && update.error.code === 'offline'
      ? t('profile.offline')
      : update.error
        ? t('profile.saveError')
        : null;

  const save = () => update.mutate(cleanName(name), { onSuccess: onClose });

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="px-5 pb-10 pt-5"
      contentContainerStyle={{ gap: 18 }}
    >
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <Text weight="black" accessibilityRole="header" className="flex-1 text-2xl">
          {t('profile.editTitle')}
        </Text>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          hitSlop={8}
          className="h-10 w-10 items-center justify-center rounded-full bg-field"
        >
          <XIcon size={18} color={colors.text} />
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        <Text weight="bold" className="ml-1 text-[13px] text-text-muted">
          {t('profile.name')}
        </Text>
        <TextField
          icon={UserIcon}
          placeholder={t('profile.namePlaceholder')}
          value={name}
          onChangeText={setName}
          maxLength={100}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="done"
          onSubmitEditing={unchanged ? undefined : save}
          autoFocus
        />
        <ErrorText message={error} />
      </View>
      <Button
        label={t('profile.save')}
        disabled={unchanged}
        loading={update.isPending}
        onPress={save}
      />
    </ScrollView>
  );
}
