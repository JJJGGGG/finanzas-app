import { DrawerFooter } from '@/components/ui/drawer-footer';
import { TAB_BAR_HEIGHT } from '@/components/ui/screen';
import { SettingsProviders } from '@/test/providers';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const BOTTOM_INSET = 34;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: BOTTOM_INSET },
};

it('keeps the language toggle above the record bar', async () => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <SettingsProviders>
        <DrawerFooter language="es" onLanguageChange={async () => {}} />
      </SettingsProviders>
    </SafeAreaProvider>,
  );

  const footer = screen.getByTestId('drawer-footer');
  expect(footer).toHaveTextContent('Idioma', { exact: false });
  expect(StyleSheet.flatten(footer.props.style).paddingBottom).toBeGreaterThanOrEqual(TAB_BAR_HEIGHT + BOTTOM_INSET);
});
