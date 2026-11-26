import { MoneyText } from '@/components/money/money-text';
import { useT } from '@/i18n';
import { SettingsProviders } from '@/test-utils/providers';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { LanguageToggle } from './language-toggle';

function Probe() {
  const t = useT();
  return (
    <>
      <LanguageToggle />
      <Text>{t.confirmation.title}</Text>
      <MoneyText amount={-4500} />
    </>
  );
}

afterEach(async () => {
  await require('expo-sqlite/kv-store').default.clear();
});

describe('LanguageToggle', () => {
  it('defaults to Spanish', async () => {
    await render(<Probe />, { wrapper: SettingsProviders });
    expect(screen.getByText('Revisa antes de guardar')).toBeTruthy();
    expect(screen.getByLabelText('Gasto de $4.500')).toBeTruthy();
  });

  it('switches copy and money formatting to English and persists it', async () => {
    await render(<Probe />, { wrapper: SettingsProviders });

    await fireEvent.press(screen.getByLabelText('English'));

    expect(screen.getByText('Review before saving')).toBeTruthy();
    expect(screen.getByLabelText(/^Expense of CLP\s?4,500$/)).toBeTruthy();
    expect(require('expo-sqlite/kv-store').default.getItemSync('language')).toBe('en');
  });
});
