import { PrivacyBadge } from '@/components/ui/privacy-controls';
import { isSetupDone, SetupProgress, type SetupStep } from '@/components/ui/setup-progress';
import { AgentProvider, useAgentModels } from '@/features/agent';
import { LanguageSettingProvider } from '@/hooks/use-language-setting';
import { MaskSettingProvider } from '@/hooks/use-mask-setting';
import { useDatabaseMigrations } from '@/hooks/use-database-migrations';
import { QueryProvider } from '@/hooks/QueryProvider';
import { ServicesProvider } from '@/hooks/ServicesProvider';
import { useT } from '@/i18n';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { color, type } from '@/theme';
import { navigationTheme } from '@/theme/navigation-theme';
import { paperTheme } from '@/theme/paper-theme';
import { SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { PaperProvider } from 'react-native-paper';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Shows the setup progress until the database is migrated and both models are loaded. */
function SetupGate({ children }: { children: ReactNode }) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const migrations = useDatabaseMigrations();
  const { speech, language } = useAgentModels();
  const t = useT();

  const steps: SetupStep[] = [
    { label: t.setup.database, isReady: migrations.success, error: migrations.error },
    { label: t.setup.voiceModel, isReady: speech.isReady, error: speech.error, progress: speech.downloadProgress },
    { label: t.setup.agentModel, isReady: language.isReady, error: language.error, progress: language.downloadProgress },
  ];

  if (isSetupDone(steps)) return children;
  return <SetupProgress steps={steps} />;
}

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
      <QueryProvider>
      <ServicesProvider>
        <LanguageSettingProvider>
          <MaskSettingProvider>
          <AgentProvider>
            <SetupGate>
              <RootStack />
            </SetupGate>
          </AgentProvider>
          </MaskSettingProvider>
        </LanguageSettingProvider>
      </ServicesProvider>
      </QueryProvider>
      </ThemeProvider>
    </PaperProvider>
  );
}
