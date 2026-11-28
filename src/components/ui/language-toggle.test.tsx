import { SettingsProviders } from '@/test/providers';
import { fireEvent, render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import { AccessibilityInfo } from 'react-native';
import { LanguageToggle } from './language-toggle';

beforeEach(async () => {
  await Storage.setItem('language', 'es');
});

afterEach(async () => {
  await (Storage as any).clear();
});

describe('LanguageToggle', () => {
  it('reports the chosen language and announces it in that language', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const onChange = jest.fn(async () => {});
    await render(<LanguageToggle language="es" onChange={onChange} />, { wrapper: SettingsProviders });

    await fireEvent.press(screen.getByLabelText('English'));

    expect(onChange).toHaveBeenCalledWith('en');
    expect(announce).toHaveBeenCalledWith('Language changed to English');
  });

  it('ignores a press on the current language', async () => {
    const onChange = jest.fn(async () => {});
    await render(<LanguageToggle language="es" onChange={onChange} />, { wrapper: SettingsProviders });

    await fireEvent.press(screen.getByLabelText('Español'));

    expect(onChange).not.toHaveBeenCalled();
  });
});
