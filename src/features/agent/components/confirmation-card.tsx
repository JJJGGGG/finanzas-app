import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MoneyText } from '@/components/ui/money-text';
import { formatDate, fromIsoDate, toIsoDate } from '@/domain/dates';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import type { MovementFieldErrors } from '@/features/movements';
import { useT } from '@/i18n';
import { minTouchTarget, space } from '@/theme';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type Draft, type DraftForm, type DraftResult, type DraftValues, editedDraftValues, reviewedDraftValues, toDraftForm } from '../model';
import { CategoryPicker, DraftEditForm, fieldErrorTexts, ReviewRow } from './draft-fields';
import { DraftOutcome } from './draft-outcome';

type ConfirmationCardProps = {
  draft: Draft;
  onConfirm: (values: DraftValues) => Promise<DraftResult>;
  onDiscard: () => void;
};

/** The draft form's state: values, translated field errors, the failure banner and edit mode. */
function useDraftForm(draft: Draft, onConfirm: ConfirmationCardProps['onConfirm']) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<DraftForm>(() => toDraftForm(draft.values));
  const [errors, setErrors] = useState<MovementFieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);

  const set = (field: keyof DraftForm) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function submit(values: DraftValues) {
    const result = await onConfirm(values);
    if (result.ok) return;
    if (result.reason === 'saveFailed') {
      setMessage(t.confirmation.saveFailed);
      return;
    }
    setErrors(result.fieldErrors);
    setMessage(t.confirmation.checkFields);
    setEditing(true);
  }

  async function save() {
    setMessage(null);
    if (!editing) return submit(reviewedDraftValues(draft.values, form));
    const edited = editedDraftValues(draft.values, form);
    if (edited.ok) return submit(edited.values);
    setErrors(edited.fieldErrors);
    setMessage(t.confirmation.checkFields);
  }

  return { editing, startEditing: () => setEditing(true), form, errors: fieldErrorTexts(t, errors), message, set, save };
}

export function ConfirmationCard({ draft, onConfirm, onDiscard }: ConfirmationCardProps) {
  const { language } = useLanguageSetting();
  const t = useT();
  const { editing, startEditing, form, errors, message, set, save } = useDraftForm(draft, onConfirm);
  const [pickingDate, setPickingDate] = useState(false);

  if (draft.status === 'saved' || draft.status === 'discarded') return <DraftOutcome draft={draft} />;

  const saving = draft.status === 'saving';
  const categoryPicker = <CategoryPicker value={form.category} error={errors.category} onChange={set('category')} />;
  const dateRow = (
    <ReviewRow
      label={t.confirmation.fields.date}
      value={formatDate(form.date, language)}
      error={errors.date}
      onEdit={() => setPickingDate(true)}
    />
  );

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

      {editing ? (
        <DraftEditForm form={form} errors={errors} onChange={set}>
          {dateRow}
          {categoryPicker}
        </DraftEditForm>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityHint={t.confirmation.editAmountHint}
            onPress={startEditing}
            style={styles.amount}>
            {/* Never masked: the user is reviewing an amount they just dictated. */}
            <MoneyText
              amount={draft.values.amount}
              direction={draft.values.type}
              language={language}
              masked={false}
              size="display"
            />
          </Pressable>
          <View>
            <ReviewRow label={t.confirmation.fields.name} value={draft.values.name} onEdit={startEditing} />
            {dateRow}
          </View>
          {categoryPicker}
        </>
      )}

      {pickingDate && (
        <DateTimePicker
          value={fromIsoDate(form.date)}
          mode="date"
          maximumDate={new Date()}
          onChange={(event, selected) => {
            setPickingDate(false);
            if (event.type === 'set' && selected) set('date')(toIsoDate(selected));
          }}
        />
      )}

      {message && <InlineBanner tone="danger" message={message} />}

      <View style={styles.actions}>
        <Button variant="tertiary" label={t.confirmation.discard} onPress={onDiscard} disabled={saving} />
        <Button variant="primary" icon="check" label={t.confirmation.save} onPress={save} loading={saving} disabled={!form.category} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[3], alignSelf: 'stretch' },
  header: { gap: space[1] },
  amount: { paddingVertical: space[2], minHeight: minTouchTarget, justifyContent: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space[2] },
});
