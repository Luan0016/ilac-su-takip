import { registerSchema } from '@ilac/shared';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { api } from '@/src/api/client';
import { authErrorKey } from '@/src/api/errors';
import { Body, Button, ErrorText, Field, Icon, Screen, useThemeColors } from '@/src/components/ui';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = registerSchema.safeParse({ email, password, consent });
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      return setError(field === 'consent' ? t('auth.consent') : field === 'password' ? t('auth.password') : t('auth.email'));
    }
    setBusy(true);
    try {
      await api.register(parsed.data.email, parsed.data.password, true);
      router.back();
    } catch (e) {
      setError(t(authErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('auth.registerTitle') }} />
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.tintSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="shield_person" size={56} />
        </View>
        <Text style={{ color: c.text, fontSize: 22, fontWeight: '800' }}>{t('auth.registerHeading')}</Text>
        <Body muted style={{ textAlign: 'center' }}>{t('auth.registerSubtitle')}</Body>
      </View>
      <Field label={t('auth.email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" icon="mail" />
      <Field label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" icon="lock" />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: consent }}
        accessibilityLabel={t('auth.consent')}
        onPress={() => setConsent(!consent)}
        style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <Icon name={consent ? 'check_box' : 'check_box_outline_blank'} color={consent ? c.tint : c.muted} />
        <Body style={{ flex: 1, fontSize: 14 }}>{t('auth.consent')}</Body>
      </Pressable>
      {error && <ErrorText>{error}</ErrorText>}
      <Button title={t('auth.registerTitle')} icon="person_add" onPress={submit} disabled={busy} />
    </Screen>
  );
}
