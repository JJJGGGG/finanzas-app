import { useT } from '@/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { LanguageSettingProvider, useLanguageSetting } from './use-language-setting';

function Probe() {
  const { setLanguage } = useLanguageSetting();
  const t = useT();
  return (
    <Pressable accessibilityRole="button" onPress={() => setLanguage('en')}>
      <Text>{t.confirmation.title}</Text>
    </Pressable>
  );
}

afterEach(async () => {
  await require('expo-sqlite/kv-store').default.clear();
});

describe('LanguageSettingProvider', () => {
  it('defaults to Spanish', async () => {
    await render(<Probe />, { wrapper: LanguageSettingProvider });
    expect(screen.getByText('Revisa antes de guardar')).toBeTruthy();
  });

  it('switches the copy to English and persists it', async () => {
    await render(<Probe />, { wrapper: LanguageSettingProvider });

    await fireEvent.press(screen.getByRole('button'));

    expect(screen.getByText('Review before saving')).toBeTruthy();
    expect(require('expo-sqlite/kv-store').default.getItemSync('language')).toBe('en');
  });
});
