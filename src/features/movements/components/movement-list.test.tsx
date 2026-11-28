import { SettingsProviders } from '@/test/providers';
import { saveLanguageSetting } from '@/utils/settings/language-setting';
import { render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Movement, MovementType } from '../model';
import { MovementList } from './movement-list';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <SettingsProviders>{children}</SettingsProviders>
    </SafeAreaProvider>
  );
}

const movement = (id: number, date: string, name: string, type: MovementType = 'expense'): Movement => ({
  id,
  name,
  category: 'Comida',
  amount: 4500,
  type,
  date,
});

async function renderList(movements: ReturnType<typeof movement>[]) {
  return render(<MovementList movements={movements} />, { wrapper: Wrapper });
}

const NOV_25 = 'miércoles, 25 de noviembre de 2026';
const NOV_20 = 'viernes, 20 de noviembre de 2026';

function expectHeaders(expected: string[]) {
  const headers = screen.getAllByRole('header');
  expect(headers).toHaveLength(expected.length);
  expected.forEach((text, i) => expect(headers[i]).toHaveTextContent(text));
}

function expectRowNames(expected: string[]) {
  const rows = screen.getAllByText(new RegExp(`^(${expected.join('|')})$`));
  expect(rows).toHaveLength(expected.length);
  expected.forEach((name, i) => expect(rows[i]).toHaveTextContent(name));
}

beforeEach(async () => {
  await (Storage as any).clear();
});

describe('MovementList', () => {
  it('shows the empty state when there are no movements', async () => {
    await renderList([]);
    expect(screen.getByText('Aún no hay gastos')).toBeTruthy();
  });

  // Dates and names are out of sorted order, so any re-sorting would fail these.
  it('groups consecutive movements by date, keeping the order they arrive in', async () => {
    await renderList([
      movement(1, '2026-11-20', 'Pan'),
      movement(2, '2026-11-25', 'Café'),
      movement(3, '2026-11-25', 'Almuerzo'),
    ]);

    expectHeaders([NOV_20, NOV_25]);
    expectRowNames(['Pan', 'Café', 'Almuerzo']);
  });

  it('starts a new group when a date reappears after another date', async () => {
    await renderList([
      movement(1, '2026-11-25', 'Café'),
      movement(2, '2026-11-20', 'Pan'),
      movement(3, '2026-11-25', 'Almuerzo'),
    ]);

    expectHeaders([NOV_25, NOV_20, NOV_25]);
    expectRowNames(['Café', 'Pan', 'Almuerzo']);
  });

  it('shows the category translated to the language setting', async () => {
    await saveLanguageSetting('en');
    await renderList([movement(1, '2026-11-25', 'Lunch')]);
    expect(screen.getByText('Food')).toBeTruthy();
  });

  it.each([
    ['expense', 'Gasto de $4.500'],
    ['income', 'Ingreso de $4.500'],
  ] as const)('shows an %s with the label %p', async (type, label) => {
    await renderList([movement(1, '2026-11-25', 'Almuerzo', type)]);
    expect(screen.getByLabelText(label)).toBeTruthy();
  });
});
