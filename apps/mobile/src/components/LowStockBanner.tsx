import type { Medication } from '@ilac/shared';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { Icon, useThemeColors } from './ui';

/** Lists low-stock medications; tapping opens the first one's detail. */
export function LowStockBanner({ meds }: { meds: Medication[] }) {
  const { t } = useTranslation();
  const c = useThemeColors();
  if (meds.length === 0) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/medications/${meds[0]!.id}`)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: c.warning, borderRadius: 14, padding: 14, backgroundColor: c.warningSoft }}>
      <Icon name="warning" size={22} color={c.warning} />
      <Text style={{ flex: 1, color: c.warning, fontWeight: '600' }}>{t('today.lowStock', { names: meds.map((m) => m.name).join(', ') })}</Text>
    </Pressable>
  );
}
