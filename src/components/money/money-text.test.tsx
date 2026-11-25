import { SettingsProviders } from '@/test-utils/providers';
import { saveMaskAmountsSetting } from '@/utils/settings/mask-setting';
import { render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import { MoneyText } from './money-text';

const nbsp = /\s/g;

async function renderMoney(props: Parameters<typeof MoneyText>[0]) {
  return render(<MoneyText {...props} />, { wrapper: SettingsProviders });
}

beforeEach(async () => {
  await (Storage as any).clear();
});

describe('MoneyText', () => {
  it('renders an expense with a minus sign and a spoken label, not color alone', async () => {
    await renderMoney({ amount: -4500 });

    expect(screen.getByText('−$4.500')).toBeTruthy();
    expect(screen.getByLabelText('Gasto de $4.500')).toBeTruthy();
  });

  it('renders income with a plus sign', async () => {
    await renderMoney({ amount: 120000 });

    expect(screen.getByText('+$120.000')).toBeTruthy();
    expect(screen.getByLabelText('Ingreso de $120.000')).toBeTruthy();
  });

  it('renders zero without a sign', async () => {
    await renderMoney({ amount: 0 });
    expect(screen.getByLabelText('$0')).toBeTruthy();
  });

  it('hides the amount when the mask is on', async () => {
    await saveMaskAmountsSetting(true);
    await renderMoney({ amount: -4500 });

    expect(screen.getByLabelText('Monto oculto')).toBeTruthy();
    expect(screen.queryByText(/4\.500/)).toBeNull();
  });

  it('forceVisible shows the amount even when masked', async () => {
    await saveMaskAmountsSetting(true);
    await renderMoney({ amount: -4500, forceVisible: true });

    expect(screen.getByLabelText('Gasto de $4.500')).toBeTruthy();
  });
});

// Guard against locale data changing the separator character.
it('test locale formats CLP with dots', () => {
  expect(new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(4500).replace(nbsp, '')).toBe('$4.500');
});
