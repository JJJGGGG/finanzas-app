import InitialSetupWrapper from '@/components/initial-setup/initial-setup-wrapper';
import { AgentProvider } from '@/hooks/agent/common/agent-context';
import TanstackQueryClientProvider from '@/hooks/tanstack-query-client-provider';
import { WhisperProvider } from '@/hooks/use-whisper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { SplashScreen, Stack } from 'expo-router';
import { MD2LightTheme, PaperProvider } from 'react-native-paper';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <PaperProvider
      settings={{
        // Mapea de forma segura los iconos internos que pide React Native Paper
        icon: (props) => <MaterialCommunityIcons {...props} />,
      }}
      theme={MD2LightTheme}>
      <TanstackQueryClientProvider>
        <WhisperProvider>
          <AgentProvider>
            <InitialSetupWrapper>
              <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="agent-chat-modal"
                  options={{
                    presentation: 'modal',
                    animation: 'slide_from_bottom',
                    headerShown: true,
                    title: 'Agent Conversation',
                  }}
                />
              </Stack>
            </InitialSetupWrapper>
          </AgentProvider>
        </WhisperProvider>
      </TanstackQueryClientProvider>
    </PaperProvider>
  );
}
