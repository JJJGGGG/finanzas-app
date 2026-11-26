import InitialSetupWrapper from '@/components/initial-setup/initial-setup-wrapper';
import { AgentProvider } from '@/hooks/agent/common/agent-context';
import { LanguageSettingProvider } from '@/hooks/use-language-setting';
import { MaskSettingProvider } from '@/hooks/use-mask-setting';
import TanstackQueryClientProvider from '@/hooks/tanstack-query-client-provider';
import { WhisperProvider } from '@/hooks/use-whisper';
import { useT } from '@/i18n';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { PrivacyBadge } from '@/components/privacy/privacy-controls';
import { color, type } from '@/theme';
import { navigationTheme } from '@/theme/navigation-theme';
import { paperTheme } from '@/theme/paper-theme';
import { SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { PaperProvider } from 'react-native-paper';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Lives inside LanguageSettingProvider so the modal title follows the language setting. */
function RootStack() {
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
      <Stack.Screen
        name="whisper-bench"
        options={{
          title: t.whisperBench.title,
          headerTitleStyle: type.heading,
          headerTintColor: color.text.primary,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <PaperProvider
      settings={{
        icon: (props) => <MaterialCommunityIcons {...props} />,
      }}
      theme={paperTheme}>
      <ThemeProvider value={navigationTheme}>
      <TanstackQueryClientProvider>
        <LanguageSettingProvider>
          <MaskSettingProvider>
          <WhisperProvider>
            <AgentProvider>
              <InitialSetupWrapper>
                <RootStack />
              </InitialSetupWrapper>
            </AgentProvider>
          </WhisperProvider>
          </MaskSettingProvider>
        </LanguageSettingProvider>
      </TanstackQueryClientProvider>
      </ThemeProvider>
    </PaperProvider>
  );
}
