import { db } from '@/db/client';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import migrations from '../../drizzle/migrations';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations as any);

  useEffect(() => {
    if (success) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [success]);
  if(!success) {
    return null;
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
  );
}
