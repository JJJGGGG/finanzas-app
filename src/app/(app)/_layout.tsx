import { RootStack } from '@/components/ui/root-stack';
import { SetupGate } from '@/components/ui/setup-gate';
import { useAgentModels } from '@/features/agent';
import { useDatabaseMigrations } from '@/hooks/use-database-migrations';
import { SplashScreen } from 'expo-router';
import { useEffect } from 'react';

/** App bootstrap inside the providers: hides the splash and keeps the app on the setup screen until it is ready. */
export default function AppLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const migrations = useDatabaseMigrations();
  const { speech, language } = useAgentModels();

  return (
    <SetupGate migrations={migrations} speech={speech} language={language}>
      <RootStack />
    </SetupGate>
  );
}
