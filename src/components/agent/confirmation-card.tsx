import { MoneyText } from '@/components/money/money-text';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InlineBanner } from '@/components/ui/inline-banner';
import { ALLOWED_CATEGORIES } from '@/db/schema';
import { Draft, DraftField, DraftResult } from '@/hooks/agent/useMovementsAgent';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import { categoryLabel, useT } from '@/i18n';
import { color, compactMaxFontScale, minTouchTarget, radius, space, type } from '@/theme';
import { formatDate, formatNumber } from '@/utils/money/format-money';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HelperText, TextInput } from 'react-native-paper';

type ConfirmationCardProps = {
  draft: Draft;
  onConfirm: (values: object) => Promise<DraftResult>;
  onDiscard: () => void;
};

type FormValues = { name: string; amount: string; category: string; date: string };

function toForm(values: Draft['values']): FormValues {
  return { name: values.name, amount: String(values.amount), category: values.category, date: values.date };
}

function CategoryChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6 }}
      style={[styles.chip, selected && styles.chipSelected]}>
      {selected && <MaterialCommunityIcons name="check" size={14} color={color.text.primary} />}
      <Text maxFontSizeMultiplier={compactMaxFontScale} style={[type.label, { color: color.text.primary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ReviewRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint={t.confirmation.editHint}
      onPress={onEdit}
      style={({ pressed }) => [styles.reviewRow, pressed && { backgroundColor: color.surface.muted }]}>
      <AppText variant="caption" tone="tertiary" style={styles.reviewLabel}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={styles.flex}>
        {value}
      </AppText>
      <MaterialCommunityIcons name="pencil-outline" size={18} color={color.text.secondary} />
    </Pressable>
  );
}

export function ConfirmationCard({ draft, onConfirm, onDiscard }: ConfirmationCardProps) {
  const { language } = useLanguageSetting();
  const t = useT();
  const LABELS: Record<DraftField, string> = t.confirmation.fields;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormValues>(() => toForm(draft.values));
  const [errors, setErrors] = useState<Partial<Record<DraftField, string>>>({});
  const [message, setMessage] = useState<string | null>(null);

  if (draft.status === 'saved' || draft.status === 'discarded') {
    const saved = draft.status === 'saved';
    return (
      <View
        accessibilityLiveRegion="polite"
        style={[styles.collapsed, { backgroundColor: saved ? color.status.success.surface : color.surface.muted }]}>
        <MaterialCommunityIcons
          name={saved ? 'check-circle' : 'close-circle-outline'}
          size={20}
          color={saved ? color.status.success.text : color.text.secondary}
        />
        <AppText variant="bodyStrong" style={{ color: saved ? color.status.success.text : color.text.secondary }}>
          {saved ? t.confirmation.saved(draft.values.name) : t.confirmation.discarded}
        </AppText>
      </View>
    );
  }

  const set = (field: keyof FormValues) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function save() {
    setMessage(null);
    const result = await onConfirm(editing ? form : draft.values);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setMessage(result.message ?? t.confirmation.checkFields);
      setEditing(true);
    }
  }

  const saving = draft.status === 'saving';
  const amountPreview = Number(form.amount.replace(/\./g, ''));

  return (
    <Card variant="raised" radiusSize="lg" style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">
          {t.confirmation.title}
        </AppText>
        <AppText variant="caption" tone="tertiary">
          {t.confirmation.notSavedYet}
        </AppText>
      </View>

      {!editing && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityHint={t.confirmation.editAmountHint}
            onPress={() => setEditing(true)}
            style={styles.amount}>
            <MoneyText amount={draft.values.amount} size="display" forceVisible />
          </Pressable>
          <View>
            <ReviewRow label={LABELS.name} value={draft.values.name} onEdit={() => setEditing(true)} />
            <ReviewRow label={LABELS.category} value={categoryLabel(t, draft.values.category)} onEdit={() => setEditing(true)} />
            <ReviewRow
              label={LABELS.date}
              value={formatDate(draft.values.date, language)}
              onEdit={() => setEditing(true)}
            />
          </View>
        </>
      )}

      {editing && (
        <View style={styles.form}>
          <View>
            <TextInput
              mode="outlined"
              label={LABELS.amount}
              value={form.amount}
              onChangeText={set('amount')}
              keyboardType="number-pad"
              error={!!errors.amount}
              right={
                Number.isFinite(amountPreview) && form.amount ? (
                  <TextInput.Affix text={formatNumber(amountPreview, language)} />
                ) : undefined
              }
            />
            <HelperText type="error" visible={!!errors.amount}>
              {errors.amount}
            </HelperText>
          </View>
          <View>
            <TextInput mode="outlined" label={LABELS.name} value={form.name} onChangeText={set('name')} error={!!errors.name} />
            <HelperText type="error" visible={!!errors.name}>
              {errors.name}
            </HelperText>
          </View>
          <View>
            <AppText variant="label" tone="secondary">
              {LABELS.category}
            </AppText>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {ALLOWED_CATEGORIES.map((c) => (
                <CategoryChip key={c} label={categoryLabel(t, c)} selected={form.category === c} onPress={() => set('category')(c)} />
              ))}
            </View>
            <HelperText type="error" visible={!!errors.category}>
              {errors.category}
            </HelperText>
          </View>
          <View>
            <TextInput
              mode="outlined"
              label={`${LABELS.date} (${t.confirmation.datePattern})`}
              value={form.date}
              onChangeText={set('date')}
              keyboardType="numbers-and-punctuation"
              error={!!errors.date}
            />
            <HelperText type="error" visible={!!errors.date}>
              {errors.date}
            </HelperText>
          </View>
        </View>
      )}

      {message && <InlineBanner tone="danger" message={message} />}

      <View style={styles.actions}>
        <Button variant="tertiary" label={t.confirmation.discard} onPress={onDiscard} disabled={saving} />
        <Button variant="primary" icon="check" label={t.confirmation.save} onPress={save} loading={saving} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[3], alignSelf: 'stretch' },
  header: { gap: space[1] },
  amount: { paddingVertical: space[2], minHeight: minTouchTarget, justifyContent: 'center' },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: minTouchTarget,
    paddingVertical: space[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border.subtle,
  },
  reviewLabel: { width: 72 },
  flex: { flex: 1 },
  form: { gap: space[1] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    minHeight: 36,
    paddingHorizontal: space[3],
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.border.strong,
    backgroundColor: color.surface.default,
  },
  chipSelected: { backgroundColor: color.status.success.surface, borderColor: color.text.accent },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space[2] },
  collapsed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    padding: space[3],
    borderRadius: radius.md,
    alignSelf: 'stretch',
  },
});
