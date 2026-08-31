import { db } from '@/db/client';
import { useWhisper, WhisperProvider } from '@/hooks/whispercontext';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Text } from 'react-native';
import migrations from '../../drizzle/migrations';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <WhisperProvider>
      <InnerLayout />
    </WhisperProvider>
  );
}


function InnerLayout() {
  const { success, error } = useMigrations(db, migrations as any);
  const { isReady, error: whisperError } = useWhisper()

  useEffect(() => {
    if (success && isReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [success]);
  if(!success && !isReady) {
    return null;
  }

  if(whisperError)
  {
    return <Text>{whisperError}</Text>
  }

  return (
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
  )

}