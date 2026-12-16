import { MEDICATION_FORMS, medicationInputSchema, scheduleInputSchema, type MedicationInput, type ScheduleInput } from '@ilac/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, View } from 'react-native';

import { todayIso } from '@/src/dates';
import { DateField, TimeField, TimeList } from './pickers';
import { Body, Button, Chip, ErrorText, Field, Icon, IconTile, Row, useThemeColors } from './ui';

const DOSE_UNITS = ['adet', 'ml', 'damla', 'mg', 'puf'];
const PLAN_ICONS = { daily: 'calendar_today', weekdays: 'date_range', interval: 'timer' } as const;

/** 1 – 2 – 3 progress dots at the top of the form. */
function StepIndicator({ step }: { step: number }) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
          {i > 0 && <View style={{ width: 36, height: 2, backgroundColor: i <= step ? c.tint : c.border }} />}
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 2,
              borderColor: i <= step ? c.tint : c.border,
              backgroundColor: i === step ? c.tint : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: i === step ? c.onTint : c.text, fontWeight: '700' }}>{i + 1}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** − value + ; the value stays typeable for decimal doses (2,5 ml). */
function Stepper({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  const c = useThemeColors();
  const n = Number(value.replace(',', '.'));
  const bump = (d: number) => onChange(String(Math.max(1, (Number.isFinite(n) ? n : 0) + d)));
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: error ? c.danger : c.border, borderRadius: 14, backgroundColor: c.card }}>
        <Pressable accessibilityRole="button" accessibilityLabel="-" onPress={() => bump(-1)} style={{ padding: 14 }}>
          <Icon name="remove" color={c.text} />
        </Pressable>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          style={{ flex: 1, textAlign: 'center', color: c.text, fontSize: 18, fontWeight: '700', minHeight: 50 }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="+" onPress={() => bump(1)} style={{ padding: 14 }}>
          <Icon name="add" color={c.text} />
        </Pressable>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

const INTERVAL_HOURS = [4, 6, 8, 12, 24];

export const MED_COLORS = ['#1F6FEB', '#E4572E', '#2E7D32', '#8E44AD', '#F2A900', '#00838F'];

/** Material Symbols icon per medication form (list rows, detail header, form tiles). */
export const FORM_ICONS: Record<MedicationInput['form'], string> = {
  tablet: 'pill',
  capsule: 'medication',
  syrup: 'medication_liquid',
  drops: 'water_drop',
  injection: 'vaccines',
  cream: 'sanitizer',
  other: 'medical_services',
};

type Props = {
  initial?: { med: MedicationInput; schedules: ScheduleInput[] };
  onSubmit: (med: MedicationInput, schedules: ScheduleInput[]) => void;
};

type Values = {
  name: string;
  form: MedicationInput['form'];
  doseAmount: string;
  doseUnit: string;
  strength: string;
  color: string;
  notes: string;
  startDate: string;
  endDate: string;
  planType: ScheduleInput['type'];
  times: string;
  weekdays: number[];
  intervalHours: string;
  anchorTime: string;
  stockQuantity: string;
  refillThresholdDays: string;
};

const STEP_FIELDS: (keyof Values)[][] = [
  ['name', 'form', 'doseAmount', 'doseUnit', 'strength', 'color', 'notes'],
  ['planType', 'times', 'weekdays', 'intervalHours', 'anchorTime', 'startDate', 'endDate'],
  ['stockQuantity', 'refillThresholdDays'],
];

const num = (s: string) => (s.trim() === '' ? NaN : Number(s.trim().replace(',', '.'))); // NaN → schema reports the field
const orNull = (s: string) => (s.trim() === '' ? null : s.trim());
const padTime = (s: string) => (/^\d:\d\d$/.test(s) ? `0${s}` : s);
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));

function toValues(initial?: Props['initial']): Values {
  const m = initial?.med;
  const s = initial?.schedules[0];
  return {
    name: m?.name ?? '',
    form: m?.form ?? 'tablet',
    doseAmount: str(m?.doseAmount ?? 1),
    doseUnit: m?.doseUnit ?? 'adet',
    strength: m?.strength ?? '',
    color: m?.color ?? MED_COLORS[0]!,
    notes: m?.notes ?? '',
    startDate: m?.startDate ?? todayIso(),
    endDate: m?.endDate ?? '',
    planType: s?.type ?? 'daily',
    times: s && s.type !== 'interval' ? s.times.join(', ') : '08:00',
    weekdays: s?.weekdays ?? [],
    intervalHours: str(s?.intervalHours ?? 8),
    anchorTime: s?.anchorTime ?? '08:00',
    stockQuantity: str(m?.stockQuantity),
    refillThresholdDays: str(m?.refillThresholdDays ?? 7),
  };
}

function toInputs(v: Values) {
  const med = {
    name: v.name,
    form: v.form,
    doseAmount: num(v.doseAmount),
    doseUnit: v.doseUnit,
    strength: orNull(v.strength),
    color: v.color,
    notes: orNull(v.notes),
    startDate: v.startDate.trim(),
    endDate: orNull(v.endDate),
    stockQuantity: num(v.stockQuantity),
    refillThresholdDays: num(v.refillThresholdDays),
  };
  const schedule =
    v.planType === 'interval'
      ? { type: v.planType, times: [], weekdays: [], intervalHours: num(v.intervalHours), anchorTime: padTime(v.anchorTime.trim()) }
      : {
          type: v.planType,
          times: [...new Set(v.times.split(',').map((t) => padTime(t.trim())).filter(Boolean))].sort(),
          weekdays: v.planType === 'weekdays' ? [...v.weekdays].sort() : [],
          intervalHours: null,
          anchorTime: null,
        };
  return { med, schedule };
}

/** Field → message for every invalid field (empty → "required", otherwise "invalid"). */
function validate(v: Values, t: (k: string) => string) {
  const { med, schedule } = toInputs(v);
  const errors: Partial<Record<keyof Values, string>> = {};
  const medResult = medicationInputSchema.safeParse(med);
  const schedResult = scheduleInputSchema.safeParse(schedule);
  const issues = [...(medResult.success ? [] : medResult.error.issues), ...(schedResult.success ? [] : schedResult.error.issues)];
  for (const issue of issues) {
    const key = issue.path[0] as keyof Values;
    const raw = v[key];
    const empty = raw === undefined || (Array.isArray(raw) ? raw.length === 0 : String(raw).trim() === '');
    errors[key] ??= empty || issue.message === 'required' ? t('common.required') : t('common.invalid');
  }
  return { errors, med: medResult.data, schedule: schedResult.data };
}

export function MedicationForm({ initial, onSubmit }: Props) {
  const { t } = useTranslation();
  const [values, setValues] = useState(() => toValues(initial));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const set = <K extends keyof Values>(key: K) => (value: Values[K]) => setValues((v) => ({ ...v, [key]: value }));

  const advance = () => {
    const result = validate(values, t);
    const stepErrors = Object.fromEntries(Object.entries(result.errors).filter(([k]) => STEP_FIELDS[step]!.includes(k as keyof Values)));
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return;
    if (step < 2) return setStep(step + 1);
    if (result.med && result.schedule) onSubmit(result.med, [result.schedule]);
  };

  const weekdayNames = t('meds.weekdayShort', { returnObjects: true }) as string[];

  return (
    <View style={{ gap: 12 }}>
      <StepIndicator step={step} />
      <Body style={{ fontWeight: '700' }}>{`${step + 1}/3 – ${t(['meds.stepInfo', 'meds.stepPlan', 'meds.stepStock'][step]!)}`}</Body>

      {step === 0 && (
        <>
          <Field label={t('meds.name')} value={values.name} onChangeText={set('name')} placeholder={t('meds.namePlaceholder')} error={errors.name} />
          <Body style={{ fontWeight: '600' }}>{t('meds.form')}</Body>
          <Row>
            {MEDICATION_FORMS.map((f) => (
              <IconTile key={f} label={t(`meds.forms.${f}`)} icon={FORM_ICONS[f]} selected={values.form === f} onPress={() => set('form')(f)} />
            ))}
          </Row>
          <Stepper label={t('meds.doseAmount')} value={values.doseAmount} onChange={set('doseAmount')} error={errors.doseAmount} />
          <Body style={{ fontWeight: '600' }}>{t('meds.doseUnit')}</Body>
          <Row>
            {DOSE_UNITS.map((u) => (
              <Chip key={u} label={u} selected={values.doseUnit === u} onPress={() => set('doseUnit')(u)} />
            ))}
          </Row>
          {errors.doseUnit ? <ErrorText>{errors.doseUnit}</ErrorText> : null}
          <Field label={t('meds.strength')} value={values.strength} onChangeText={set('strength')} error={errors.strength} />
          <Body muted>{t('meds.color')}</Body>
          <Row>
            {MED_COLORS.map((color) => (
              <Chip key={color} label={values.color === color ? '✓' : ' '} color={color} selected={values.color === color} onPress={() => set('color')(color)} />
            ))}
          </Row>
          <Field label={t('meds.notes')} value={values.notes} onChangeText={set('notes')} error={errors.notes} />
        </>
      )}

      {step === 1 && (
        <>
          <Body style={{ fontWeight: '600' }}>{t('meds.planType')}</Body>
          <Row>
            {(['daily', 'weekdays', 'interval'] as const).map((type) => (
              <IconTile key={type} label={t(`meds.planTypes.${type}`)} icon={PLAN_ICONS[type]} selected={values.planType === type} onPress={() => set('planType')(type)} />
            ))}
          </Row>
          {values.planType === 'weekdays' && (
            <>
              <Body muted>{t('meds.weekdays')}</Body>
              <Row>
                {weekdayNames.map((name, i) => {
                  const day = i + 1;
                  const on = values.weekdays.includes(day);
                  return <Chip key={day} label={name} selected={on} onPress={() => set('weekdays')(on ? values.weekdays.filter((d) => d !== day) : [...values.weekdays, day])} />;
                })}
              </Row>
              {errors.weekdays ? <ErrorText>{errors.weekdays}</ErrorText> : null}
            </>
          )}
          {values.planType === 'interval' ? (
            <>
              <Body muted>{t('meds.intervalHours')}</Body>
              <Row>
                {INTERVAL_HOURS.map((h) => (
                  <Chip key={h} label={t('meds.everyHours', { count: h })} selected={values.intervalHours === String(h)} onPress={() => set('intervalHours')(String(h))} />
                ))}
              </Row>
              {errors.intervalHours ? <ErrorText>{errors.intervalHours}</ErrorText> : null}
              <TimeField label={t('meds.anchorTime')} value={values.anchorTime} onChange={set('anchorTime')} error={errors.anchorTime} />
            </>
          ) : (
            <TimeList
              label={t('meds.times')}
              times={values.times.split(',').map((x) => x.trim()).filter(Boolean)}
              onChange={(times) => set('times')(times.join(', '))}
              error={errors.times}
            />
          )}
          <DateField label={t('meds.startDate')} value={values.startDate} onChange={set('startDate')} error={errors.startDate} />
          <DateField label={t('meds.endDate')} value={values.endDate} onChange={set('endDate')} error={errors.endDate} optional />
        </>
      )}

      {step === 2 && (
        <>
          <Field label={t('meds.stockQuantity')} value={values.stockQuantity} onChangeText={set('stockQuantity')} keyboardType="decimal-pad" icon="inventory_2" error={errors.stockQuantity} />
          <Field label={t('meds.refillThresholdDays')} value={values.refillThresholdDays} onChangeText={set('refillThresholdDays')} keyboardType="number-pad" icon="notifications" error={errors.refillThresholdDays} />
        </>
      )}

      <Row style={{ justifyContent: 'space-between' }}>
        {step > 0 ? <Button title={t('common.back')} icon="arrow_back" variant="secondary" onPress={() => (setErrors({}), setStep(step - 1))} /> : <View />}
        <Button title={step < 2 ? t('common.next') : t('common.save')} icon={step < 2 ? 'arrow_forward' : 'check'} onPress={advance} />
      </Row>
    </View>
  );
}
