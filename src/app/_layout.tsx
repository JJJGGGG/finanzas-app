import InitialLoadingBar from '@/components/initial-loading-bar';
import { db } from '@/db/client';
import { useWhisper, WhisperProvider } from '@/hooks/use-whisper';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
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
  const { success, error: migrationsError } = useMigrations(db, migrations as any);
  const { isReady, error: whisperError, downloadProgress } = useWhisper()

  useEffect(() => {
    if (success && isReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [success]);
  
  if(!success) {
    return <InitialLoadingBar state="Updating database..." percentage={50} />
  }

  if(!isReady) {
    return <InitialLoadingBar state="Downloading Speech to Text model..." percentage={downloadProgress} />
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