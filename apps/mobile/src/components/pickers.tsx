import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SymbolView } from 'expo-symbols';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { hhmm, todayIso } from '@/src/dates';
import { ErrorText, Field, useThemeColors } from './ui';

// shortcut: the native picker opens on Android (the target); web and iOS keep typed input until iOS is tested.
const nativePicker = Platform.OS === 'android';

const toDate = (hhmmText: string) => {
  const [h, m] = hhmmText.split(':').map(Number);
  const d = new Date();
  d.setHours(h ?? 8, m ?? 0, 0, 0);
  return d;
};
const dayToDate = (iso: string) => {
  const [y, mo, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, mo - 1, d);
};

export function pickTime(current: string, onPick: (hhmm: string) => void) {
  DateTimePickerAndroid.open({
    value: toDate(current),
    mode: 'time',
    is24Hour: true,
    onChange: (event, date) => event.type === 'set' && date && onPick(hhmm(date)),
  });
}

function PickerBox({ label, value, icon, onPress, error, trailing }: { label: string; value: string; icon: 'clock' | 'calendar'; onPress: () => void; error?: string; trailing?: React.ReactNode }) {
  const c = useThemeColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.muted }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={onPress}
        style={({ pressed }) => [styles.box, { backgroundColor: c.card, borderColor: error ? c.danger : c.border, opacity: pressed ? 0.7 : 1 }]}>
        <SymbolView
          name={icon === 'clock' ? { ios: 'clock', android: 'schedule', web: 'schedule' } : { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
          tintColor={c.tint}
          size={20}
        />
        <Text style={[styles.value, { color: c.text }]}>{value}</Text>
        {trailing}
      </Pressable>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

/** A single wall-clock time, picked from the phone's clock dialog. */
export function TimeField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  if (!nativePicker) return <Field label={label} value={value} onChangeText={onChange} placeholder="08:00" error={error} />;
  return <PickerBox label={label} value={value} icon="clock" error={error} onPress={() => pickTime(value, onChange)} />;
}

/** A calendar day ('YYYY-MM-DD'). With `optional`, an empty value means "none" and can be cleared. */
export function DateField(props: { label: string; value: string; onChange: (v: string) => void; error?: string; optional?: boolean }) {
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const { label, value, onChange, error, optional } = props;
  if (!nativePicker) return <Field label={label} value={value} onChangeText={onChange} placeholder="2026-12-31" error={error} />;

  const shown = value ? dayToDate(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }) : t('pickers.noEnd');
  const open = () =>
    DateTimePickerAndroid.open({
      value: value ? dayToDate(value) : new Date(),
      mode: 'date',
      onChange: (event, date) => event.type === 'set' && date && onChange(todayIso(date)),
    });
  const clear =
    optional && value ? (
      <Pressable accessibilityRole="button" accessibilityLabel={t('pickers.clear')} onPress={() => onChange('')} hitSlop={12}>
        <Text style={{ color: c.muted, fontSize: 18 }}>✕</Text>
      </Pressable>
    ) : null;
  return <PickerBox label={label} value={shown} icon="calendar" error={error} onPress={open} trailing={clear} />;
}

/** Dose times as removable chips plus an "add time" button that opens the clock. */
export function TimeList({ label, times, onChange, error }: { label: string; times: string[]; onChange: (times: string[]) => void; error?: string }) {
  const { t } = useTranslation();
  const c = useThemeColors();
  const add = (time: string) => onChange([...new Set([...times, time])].sort());
  if (!nativePicker) return <Field label={label} value={times.join(', ')} onChangeText={(v) => onChange(v.split(',').map((s) => s.trim()).filter(Boolean))} placeholder="08:00, 20:00" error={error} />;

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.muted }]}>{label}</Text>
      <View style={styles.chips}>
        {times.map((time) => (
          <View key={time} style={[styles.timeChip, { backgroundColor: c.tintSoft, borderColor: c.tint }]}>
            <Text style={[styles.timeText, { color: c.tint }]}>{time}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`${time} ${t('common.delete')}`} hitSlop={10} onPress={() => onChange(times.filter((x) => x !== time))}>
              <Text style={{ color: c.tint, fontSize: 16 }}>✕</Text>
            </Pressable>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => pickTime(times[times.length - 1] ?? '08:00', add)}
          style={({ pressed }) => [styles.addChip, { borderColor: c.tint, opacity: pressed ? 0.7 : 1 }]}>
          <Text style={{ color: c.tint, fontWeight: '600' }}>{`+ ${t('pickers.addTime')}`}</Text>
        </Pressable>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500' },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 52 },
  value: { flex: 1, fontSize: 16, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeChip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, minHeight: 40 },
  timeText: { fontSize: 16, fontWeight: '700' },
  addChip: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
});
