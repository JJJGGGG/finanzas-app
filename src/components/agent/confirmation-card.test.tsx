import type { Draft, DraftResult } from '@/hooks/agent/useMovementsAgent';
import { SettingsProviders } from '@/test-utils/providers';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ConfirmationCard } from './confirmation-card';

const values = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };
const review: Draft = { status: 'review', values };

async function renderCard(
  draft: Draft,
  onConfirm: (values: object) => Promise<DraftResult> = jest.fn(async () => ({ ok: true }) as DraftResult),
) {
  const onDiscard = jest.fn();
  await render(<ConfirmationCard draft={draft} onConfirm={onConfirm} onDiscard={onDiscard} />, {
    wrapper: SettingsProviders,
  });
  return { onConfirm, onDiscard };
}

describe('ConfirmationCard', () => {
  it('shows the draft and says nothing is saved yet', async () => {
    await renderCard(review);

    expect(screen.getByText('Revisa antes de guardar')).toBeTruthy();
    expect(screen.getByText('Aún no se ha guardado nada.')).toBeTruthy();
    expect(screen.getByLabelText('Gasto de $4.500')).toBeTruthy();
    expect(screen.getByLabelText('Nombre: Almuerzo')).toBeTruthy();
    expect(screen.getByLabelText('Categoría: Comida')).toBeTruthy();
  });

  it('shows the amount even when amounts are masked', async () => {
    const Storage = require('expo-sqlite/kv-store').default;
    await Storage.setItem('mask-amounts', 'true');
    await renderCard(review);
    expect(screen.getByLabelText('Gasto de $4.500')).toBeTruthy();
    await Storage.clear();
  });

  it('confirms the draft values unchanged', async () => {
    const { onConfirm } = await renderCard(review);

    await fireEvent.press(screen.getByLabelText('Guardar'));

    expect(onConfirm).toHaveBeenCalledWith(values);
  });

  it('confirms edited values from the form', async () => {
    const { onConfirm } = await renderCard(review);

    await fireEvent.press(screen.getByLabelText('Nombre: Almuerzo'));
    await fireEvent.press(screen.getByLabelText('Salud'));
    await fireEvent.changeText(screen.getByDisplayValue('Almuerzo'), 'Farmacia');
    await fireEvent.press(screen.getByLabelText('Guardar'));

    expect(onConfirm).toHaveBeenCalledWith({ name: 'Farmacia', amount: '-4500', category: 'Salud', date: '2026-11-25' });
  });

  it('category chips behave as radio buttons', async () => {
    await renderCard(review);
    await fireEvent.press(screen.getByLabelText('Nombre: Almuerzo'));

    expect(screen.getByRole('radio', { name: 'Comida' }).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByRole('radio', { name: 'Salud' }).props.accessibilityState).toMatchObject({ selected: false });
  });

  it('shows field errors and a banner when saving fails', async () => {
    const onConfirm = jest.fn(async (_values: object): Promise<DraftResult> => ({ ok: false, fieldErrors: { name: 'Nombre muy corto' } }));
    await renderCard(review, onConfirm);

    await fireEvent.press(screen.getByLabelText('Guardar'));

    expect(screen.getByText('Nombre muy corto')).toBeTruthy();
    expect(screen.getByText('Revisa los campos marcados.')).toBeTruthy();
  });

  it('discard calls onDiscard and never onConfirm', async () => {
    const { onConfirm, onDiscard } = await renderCard(review);

    await fireEvent.press(screen.getByLabelText('Descartar'));

    expect(onDiscard).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('disables discard while saving', async () => {
    await renderCard({ status: 'saving', values });
    expect(screen.getByLabelText('Descartar').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('collapses to a saved confirmation', async () => {
    await renderCard({ status: 'saved', values });
    expect(screen.getByText('Guardado: Almuerzo')).toBeTruthy();
    expect(screen.queryByLabelText('Guardar')).toBeNull();
  });

  it('collapses to discarded', async () => {
    await renderCard({ status: 'discarded', values });
    expect(screen.getByText('Descartado')).toBeTruthy();
  });
});
