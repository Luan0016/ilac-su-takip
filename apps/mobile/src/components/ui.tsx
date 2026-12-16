import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions, type TextStyle, type ViewStyle } from 'react-native';

import Colors from '@/constants/Colors';
import { useTheme } from '@/src/store/theme';

// Palette for the theme the user picked in Settings (dark by default).
export function useThemeColors() {
  return Colors[useTheme((s) => s.mode)];
}

/** Material Symbols icon (Android/web). shortcut: iOS falls back to a generic SF symbol until iOS is targeted. */
export function Icon({ name, size = 22, color }: { name: string; size?: number; color?: string }) {
  const c = useThemeColors();
  return <SymbolView name={{ ios: 'circle', android: name as never, web: name as never }} size={size} tintColor={color ?? c.tint} />;
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const c = useThemeColors();
  const style = [styles.screen, { backgroundColor: c.background }];
  return scroll ? (
    <ScrollView style={style} contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[style, styles.screenContent]}>{children}</View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const c = useThemeColors();
  return <Text style={[styles.title, { color: c.text }]}>{children}</Text>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const c = useThemeColors();
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.section, { color: c.text }]}>{children}</Text>
      {right}
    </View>
  );
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: TextStyle }) {
  const c = useThemeColors();
  return <Text style={[styles.body, { color: muted ? c.muted : c.text }, style]}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  const c = useThemeColors();
  return <Text style={[styles.error, { color: c.danger }]}>{children}</Text>;
}

export function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences';
  icon?: string;
  hideLabel?: boolean;
}) {
  const c = useThemeColors();
  return (
    <View style={styles.field}>
      {!props.hideLabel && <Text style={[styles.label, { color: c.text }]}>{props.label}</Text>}
      <View style={[styles.inputBox, { borderColor: props.error ? c.danger : c.border, backgroundColor: c.card }]}>
        {props.icon ? <Icon name={props.icon} size={20} color={c.muted} /> : null}
        <TextInput
          accessibilityLabel={props.label}
          value={props.value}
          onChangeText={props.onChangeText}
          keyboardType={props.keyboardType}
          placeholder={props.placeholder ?? (props.hideLabel ? props.label : undefined)}
          placeholderTextColor={c.muted}
          secureTextEntry={props.secureTextEntry}
          autoCapitalize={props.autoCapitalize}
          style={[styles.input, { color: c.text }]}
        />
      </View>
      {props.error ? <ErrorText>{props.error}</ErrorText> : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
  icon,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
  icon?: string;
}) {
  const c = useThemeColors();
  const bg = variant === 'primary' ? c.tint : 'transparent';
  const fg = variant === 'primary' ? c.onTint : variant === 'danger' ? c.danger : c.tint;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: variant === 'primary' ? c.tint : fg, opacity: pressed || disabled ? 0.6 : 1 }, style]}>
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color }: { label: string; selected: boolean; onPress: () => void; color?: string }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { borderColor: selected ? c.tint : c.border, borderWidth: selected ? 2 : 1, backgroundColor: color ?? (selected ? c.tintSoft : c.card) }]}>
      <Text style={{ color: color ? '#FFFFFF' : selected ? c.tint : c.text, fontWeight: selected ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

/** Square choice with an icon above its label (medication form, plan type). */
export function IconTile({ label, icon, selected, onPress, style }: { label: string; icon: string; selected: boolean; onPress: () => void; style?: ViewStyle }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.tile, { borderColor: selected ? c.tint : c.border, backgroundColor: selected ? c.tintSoft : c.card }, style]}>
      <Icon name={icon} size={26} color={selected ? c.tint : c.text} />
      <Text style={{ color: selected ? c.tint : c.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

/** Rounded square holding an icon, used at the start of list rows. */
export function IconBadge({ icon, color }: { icon: string; color?: string }) {
  const c = useThemeColors();
  return (
    <View style={[styles.badge, { backgroundColor: c.tintSoft }]}>
      <Icon name={icon} size={22} color={color ?? c.tint} />
    </View>
  );
}

/** Settings-style row: icon, label, optional value and, when tappable, a chevron. */
export function ListRow({ icon, label, value, onPress }: { icon: string; label: string; value?: string; onPress?: () => void }) {
  const c = useThemeColors();
  const content = (
    <>
      <Icon name={icon} size={22} />
      <Text style={[styles.listLabel, { color: c.text }]}>{label}</Text>
      {value ? <Text style={{ color: c.muted }}>{value}</Text> : null}
      {onPress && <Icon name="chevron_right" size={22} color={c.muted} />}
    </>
  );
  if (!onPress) return <View style={styles.listRow}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.listRow, { opacity: pressed ? 0.7 : 1 }]}>
      {content}
    </Pressable>
  );
}

export function Divider() {
  const c = useThemeColors();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />;
}

export function ProgressBar({ value, color, track }: { value: number; color?: string; track?: string }) {
  const c = useThemeColors();
  return (
    <View style={[styles.track, { backgroundColor: track ?? c.border }]}>
      <View style={[styles.fill, { width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: color ?? c.tint }]} />
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useThemeColors();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: { padding: 16, gap: 14 },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22 },
  field: { gap: 8 },
  label: { fontSize: 15, fontWeight: '600' },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, minHeight: 52 },
  input: { flex: 1, fontSize: 16, minHeight: 50 },
  error: { fontSize: 13 },
  button: { flexDirection: 'row', gap: 8, borderWidth: 1.5, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center', minHeight: 52, justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: { borderRadius: 12, paddingVertical: 8, paddingHorizontal: 16, minHeight: 42, minWidth: 42, justifyContent: 'center', alignItems: 'center' },
  tile: { width: '31%', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderRadius: 14, paddingVertical: 14, minHeight: 82 },
  badge: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  listLabel: { flex: 1, fontSize: 16, fontWeight: '500' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
});
