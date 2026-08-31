import InitialSetupWrapper from '@/components/initial-setup/initial-setup-wrapper';
import { AgentProvider } from '@/hooks/agent/agent-context';
import { WhisperProvider } from '@/hooks/use-whisper';
import { SplashScreen, Stack } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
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
  );
}
