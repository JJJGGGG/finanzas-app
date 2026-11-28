import { AppText } from '@/components/ui/app-text';
import { ALLOWED_CATEGORIES } from '@/features/movements';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import { categoryLabel, useT } from '@/i18n';
import { color, compactMaxFontScale, minTouchTarget, radius, space, type } from '@/theme';
import { formatNumber, parseAmount } from '@/utils/money/format-money';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HelperText, TextInput } from 'react-native-paper';
import type { DraftField, DraftForm } from '../model';

export type FieldErrors = Partial<Record<DraftField, string>>;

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

type CategoryPickerProps = { value: string; error?: string; onChange: (category: string) => void };

/** The category chips; the user must pick one before saving. */
export function CategoryPicker({ value, error, onChange }: CategoryPickerProps) {
  const t = useT();
  return (
    <View>
      <AppText variant="label" tone="secondary">
        {t.confirmation.fields.category}
      </AppText>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {ALLOWED_CATEGORIES.map((c) => (
          <CategoryChip key={c} label={categoryLabel(t, c)} selected={value === c} onPress={() => onChange(c)} />
        ))}
      </View>
      <HelperText type={error ? 'error' : 'info'} visible={!!error || !value}>
        {error ?? t.confirmation.pickCategory}
      </HelperText>
    </View>
  );
}

export function ReviewRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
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

type DraftEditFormProps = {
  form: DraftForm;
  errors: FieldErrors;
  onChange: (field: keyof DraftForm) => (value: string) => void;
  children: ReactNode;
};

/** The amount and name inputs, shown when the user taps a field; `children` adds the date and category. */
export function DraftEditForm({ form, errors, onChange, children }: DraftEditFormProps) {
  const t = useT();
  const { language } = useLanguageSetting();
  const amountPreview = parseAmount(form.amount);
  return (
    <View style={styles.form}>
      <View>
        <TextInput
          mode="outlined"
          label={t.confirmation.fields.amount}
          value={form.amount}
          onChangeText={onChange('amount')}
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
        <TextInput
          mode="outlined"
          label={t.confirmation.fields.name}
          value={form.name}
          onChangeText={onChange('name')}
          error={!!errors.name}
        />
        <HelperText type="error" visible={!!errors.name}>
          {errors.name}
        </HelperText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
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
});
