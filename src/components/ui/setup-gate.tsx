import { isSetupDone, SetupProgress, type SetupStep } from '@/components/ui/setup-progress';
import { useT } from '@/i18n';
import type { ReactNode } from 'react';

type MigrationsStatus = { success: boolean; error?: unknown };
type ModelStatus = { isReady: boolean; error?: unknown; downloadProgress: number };

type SetupGateProps = {
  migrations: MigrationsStatus;
  speech: ModelStatus;
  language: ModelStatus;
  children: ReactNode;
};

/** Shows the setup progress until the database is migrated and both models are loaded. */
export function SetupGate({ migrations, speech, language, children }: SetupGateProps) {
  const t = useT();

  const steps: SetupStep[] = [
    { label: t.setup.database, isReady: migrations.success, error: migrations.error },
    { label: t.setup.voiceModel, isReady: speech.isReady, error: speech.error, progress: speech.downloadProgress },
    { label: t.setup.agentModel, isReady: language.isReady, error: language.error, progress: language.downloadProgress },
  ];

  if (isSetupDone(steps)) return children;
  return <SetupProgress steps={steps} />;
}
