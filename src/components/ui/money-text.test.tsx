import { SettingsProviders } from '@/test/providers';
import { render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import { MoneyText } from './money-text';

const nbsp = /\s/g;

type Props = Parameters<typeof MoneyText>[0];

async function renderMoney(props: Pick<Props, 'amount'> & Partial<Props>) {
  return render(<MoneyText language="es" masked={false} {...props} />, { wrapper: SettingsProviders });
}

beforeEach(async () => {
  await (Storage as any).clear();
  await Storage.setItem('language', 'es');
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

  it('hides the amount when masked', async () => {
    await renderMoney({ amount: -4500, masked: true });

    expect(screen.getByLabelText('Monto oculto')).toBeTruthy();
    expect(screen.queryByText(/4\.500/)).toBeNull();
  });

  it('formats the amount for the language it is given', async () => {
    await Storage.setItem('language', 'en');
    await renderMoney({ amount: -4500, language: 'en' });

    expect(screen.getByLabelText(/^Expense of CLP\s?4,500$/)).toBeTruthy();
  });
});

// Guard against locale data changing the separator character.
it('test locale formats CLP with dots', () => {
  expect(new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(4500).replace(nbsp, '')).toBe('$4.500');
});
