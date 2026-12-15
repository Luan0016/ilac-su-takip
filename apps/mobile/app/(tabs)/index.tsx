import { dosesForDay, isLowStock } from '@ilac/shared';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CupButtons } from '@/src/components/CupButtons';
import { DoseCard } from '@/src/components/DoseCard';
import { LowStockBanner } from '@/src/components/LowStockBanner';
import { NotificationBanner } from '@/src/components/NotificationBanner';
import { View } from 'react-native';

import { Body, Card, Screen, Title, useThemeColors } from '@/src/components/ui';
import { WaterRing } from '@/src/components/WaterRing';
import { clearDoseStatus, setDoseStatus, useDoseLogs } from '@/src/db/repo/doses';
import { useMedications } from '@/src/db/repo/medications';
import { addWater, useWaterToday } from '@/src/db/repo/water';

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
  const now = useNow();
  const { meds, schedules } = useMedications();
  const logs = useDoseLogs();
  const doses = dosesForDay(meds, schedules, logs, now);
  const water = useWaterToday(now);
  const lowStock = meds.filter((m) => isLowStock(m, schedules.filter((s) => s.medicationId === m.id), logs, now));

  const c = useThemeColors();
  const takenCount = doses.filter((d) => d.log?.status === 'taken').length;

  if (!water.settings.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Screen>
      <Card style={{ backgroundColor: c.tint, borderColor: c.tint }}>
        <Body style={{ color: c.onTint, opacity: 0.85 }}>{now.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}</Body>
        <Title>
          <Body style={{ color: c.onTint, fontSize: 24, fontWeight: '800' }}>
            {doses.length === 0 ? t('today.noPlan') : t('today.progress', { taken: takenCount, total: doses.length })}
          </Body>
        </Title>
        {doses.length > 0 && (
          <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' }}>
            <View style={{ height: 8, width: `${Math.round((takenCount / doses.length) * 100)}%`, backgroundColor: c.onTint }} />
          </View>
        )}
      </Card>
      <NotificationBanner />
      <LowStockBanner meds={lowStock} />
      {doses.length === 0 && <Body muted>{t('today.empty')}</Body>}
      {doses.map((dose) => (
        <DoseCard
          key={`${dose.medication.id}|${dose.scheduledAt.toISOString()}`}
          dose={dose}
          now={now}
          onTake={() => setDoseStatus(dose.medication.id, dose.scheduledAt, 'taken')}
          onSkip={() => setDoseStatus(dose.medication.id, dose.scheduledAt, 'skipped')}
          onUndo={() => clearDoseStatus(dose.medication.id, dose.scheduledAt)}
        />
      ))}
      <Card>
        <Body style={{ fontWeight: '600' }}>{t('today.water')}</Body>
        <WaterRing size="sm" totalMl={water.totalMl} goalMl={water.settings.dailyGoalMl} />
        <CupButtons sizes={water.settings.cupSizesMl} onAdd={addWater} />
      </Card>
    </Screen>
  );
}
