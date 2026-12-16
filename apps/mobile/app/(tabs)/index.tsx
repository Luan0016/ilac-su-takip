import { dosesForDay, isLowStock } from '@ilac/shared';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { DoseCard } from '@/src/components/DoseCard';
import { LowStockBanner } from '@/src/components/LowStockBanner';
import { NotificationBanner } from '@/src/components/NotificationBanner';
import { Body, Card, Divider, Icon, IconBadge, ProgressBar, Screen, SectionTitle, useThemeColors } from '@/src/components/ui';
import { clearDoseStatus, setDoseStatus, useDoseLogs } from '@/src/db/repo/doses';
import { useMedications } from '@/src/db/repo/medications';
import { useWaterToday } from '@/src/db/repo/water';

/** Re-renders every minute so "late" labels and the day roll over without reopening the app. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function TodayScreen() {
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const now = useNow();
  const { meds, schedules } = useMedications();
  const logs = useDoseLogs();
  const doses = dosesForDay(meds, schedules, logs, now);
  const water = useWaterToday(now);
  const lowStock = meds.filter((m) => isLowStock(m, schedules.filter((s) => s.medicationId === m.id), logs, now));
  const takenCount = doses.filter((d) => d.log?.status === 'taken').length;
  const waterGoal = water.settings.dailyGoalMl;

  if (!water.settings.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Screen>
      <View style={[styles.hero, { backgroundColor: c.hero }]}>
        <Text style={{ color: c.heroText, opacity: 0.8 }}>{now.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="medication" size={28} color={c.heroText} />
          <Text style={[styles.heroText, { color: c.heroText }]}>{doses.length === 0 ? t('today.noPlan') : t('today.progress', { taken: takenCount, total: doses.length })}</Text>
        </View>
        {doses.length > 0 && <ProgressBar value={takenCount / doses.length} color={c.heroText} track="rgba(255,255,255,0.22)" />}
      </View>

      <NotificationBanner />
      <LowStockBanner meds={lowStock} />

      <Card style={{ gap: 4 }}>
        <SectionTitle
          right={
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/medications')}>
              <Text style={{ color: c.tint, fontWeight: '600' }}>{`${t('today.all')} ›`}</Text>
            </Pressable>
          }>
          {t('today.title')}
        </SectionTitle>
        {doses.length === 0 && <Body muted>{t('today.empty')}</Body>}
        {doses.map((dose, i) => (
          <View key={`${dose.medication.id}|${dose.scheduledAt.toISOString()}`}>
            {i > 0 && <Divider />}
            <DoseCard
              dose={dose}
              now={now}
              onTake={() => setDoseStatus(dose.medication.id, dose.scheduledAt, 'taken')}
              onSkip={() => setDoseStatus(dose.medication.id, dose.scheduledAt, 'skipped')}
              onUndo={() => clearDoseStatus(dose.medication.id, dose.scheduledAt)}
            />
          </View>
        ))}
      </Card>

      <Pressable accessibilityRole="button" onPress={() => router.navigate('/water')}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBadge icon="water_drop" color={c.water} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 16 }}>{t('today.water')}</Text>
              <Text style={{ color: c.muted }}>{t('water.progress', { total: water.totalMl, goal: waterGoal })}</Text>
            </View>
            <View style={[styles.pill, { backgroundColor: c.tintSoft }]}>
              <Text style={{ color: c.tint, fontWeight: '700' }}>{t('common.percent', { value: Math.min(100, Math.round((water.totalMl / waterGoal) * 100)) })}</Text>
            </View>
          </View>
          <ProgressBar value={water.totalMl / waterGoal} />
        </Card>
      </Pressable>
    </Screen>
  );
}

const styles = {
  hero: { borderRadius: 18, padding: 18, gap: 10 },
  heroText: { fontSize: 22, fontWeight: '800' as const },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
};
