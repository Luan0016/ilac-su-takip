import { daysLeft } from '@ilac/shared';
import { Link, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FORM_ICONS } from '@/src/components/MedicationForm';
import { Body, Button, Card, IconBadge, Screen, useThemeColors } from '@/src/components/ui';
import { useDoseLogs } from '@/src/db/repo/doses';
import { useMedications } from '@/src/db/repo/medications';

export default function MedicationsScreen() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const { meds, schedules } = useMedications();
  const logs = useDoseLogs();

  return (
    <Screen>
      <Button title={t('meds.add')} icon="add" onPress={() => router.push('/medications/edit')} />
      {meds.length === 0 && <Body muted>{t('meds.empty')}</Body>}
      {meds.map((med) => {
        const left = daysLeft(med, schedules.filter((s) => s.medicationId === med.id), logs);
        const low = left !== null && left <= med.refillThresholdDays;
        return (
          <Link key={med.id} href={`/medications/${med.id}`} asChild>
            <Pressable accessibilityRole="button">
              <Card style={styles.row}>
                <IconBadge icon={FORM_ICONS[med.form]} color={med.color} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{med.name}</Text>
                  <Text style={{ color: c.muted }}>{med.strength ?? `${med.doseAmount} ${med.doseUnit}`}</Text>
                </View>
                {left !== null && (
                  <View style={[styles.badge, { borderColor: low ? c.warning : c.border }]}>
                    <Text style={{ color: low ? c.warning : c.text, fontWeight: '600' }}>{t('meds.daysLeft', { count: left })}</Text>
                  </View>
                )}
              </Card>
            </Pressable>
          </Link>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
});
