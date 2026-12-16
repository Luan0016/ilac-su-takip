import type { DayDose } from '@ilac/shared';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { hhmm } from '@/src/dates';
import { Icon, useThemeColors } from './ui';

type Props = { dose: DayDose; now: Date; onTake: () => void; onSkip: () => void; onUndo: () => void };

/** One dose in the day list: tap the circle to take it (or undo), "Atla" to skip. */
export function DoseCard({ dose, now, onTake, onSkip, onUndo }: Props) {
  const { t } = useTranslation();
  const c = useThemeColors();
  const { medication: med, scheduledAt, log } = dose;
  const status = log?.status;
  const done = status === 'taken' || status === 'skipped';
  const late = !log && scheduledAt.getTime() < now.getTime();

  const statusText =
    status === 'taken' && log?.takenAt
      ? { text: t('today.takenAt', { time: hhmm(new Date(log.takenAt)) }), color: c.success }
      : status === 'skipped'
        ? { text: t('today.skipped'), color: c.muted }
        : status === 'missed'
          ? { text: t('today.missed'), color: c.danger }
          : late
            ? { text: t('today.late'), color: c.warning }
            : null;

  return (
    <View style={[styles.row, { opacity: done ? 0.7 : 1 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={done ? t('today.undo') : t('today.take')}
        hitSlop={10}
        onPress={done ? onUndo : onTake}>
        <Icon
          name={status === 'taken' ? 'check_circle' : status === 'skipped' ? 'cancel' : 'radio_button_unchecked'}
          size={30}
          color={status === 'taken' ? c.tint : status === 'skipped' ? c.muted : c.text}
        />
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.time, { color: c.text }]}>{hhmm(scheduledAt)}</Text>
        <Text style={[styles.name, { color: c.text }]}>{med.name}</Text>
        <Text style={{ color: c.muted, fontSize: 13 }}>{`${med.strength ? `${med.strength} · ` : ''}${med.doseAmount} ${med.doseUnit}`}</Text>
        {statusText ? <Text style={{ color: statusText.color, fontSize: 13, fontWeight: '600' }}>{statusText.text}</Text> : null}
      </View>
      {!status && (
        <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={[styles.skip, { borderColor: c.border }]}>
          <Text style={{ color: c.muted, fontWeight: '600' }}>{t('today.skip')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  time: { fontSize: 15, fontWeight: '700' },
  name: { fontSize: 16, fontWeight: '600' },
  skip: { borderWidth: 1, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 },
});
