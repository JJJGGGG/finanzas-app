import { PrivacyBadge } from '@/components/ui/privacy-controls';
import { useT } from '@/i18n';
import { color, type } from '@/theme';
import { Stack } from 'expo-router';

/** The app's root navigator: the tabs and the record-expense modal. Rendered inside the language provider so the modal title follows the language setting. */
export function RootStack() {
  const t = useT();
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="agent-chat-modal"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
          headerShown: true,
          title: t.screens.recordExpense,
          headerTitleStyle: type.heading,
          headerTintColor: color.text.primary,
          headerRight: () => <PrivacyBadge />,
        }}
      />
    </Stack>
  );
}
