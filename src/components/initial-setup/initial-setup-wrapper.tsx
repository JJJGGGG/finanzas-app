import { db } from '@/db/client';
import { useAgentContext } from '@/hooks/agent/common/agent-context';
import { useWhisper } from '@/hooks/use-whisper';
import { useT } from '@/i18n';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { SplashScreen } from 'expo-router';
import { ReactNode, useEffect } from "react";
import migrations from '../../../drizzle/migrations';
import SetupProgress, { SetupStep, SetupStepStatus } from './setup-progress';

type InitialSetupWrapperProps = {
  children: ReactNode
}

function statusOf(isReady: boolean, error: unknown): SetupStepStatus {
  if (error) return 'error';
  return isReady ? 'done' : 'active';
}

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  if (error instanceof Error) return error.message;
  return String(error);
}

export default function InitialSetupWrapper({children}: InitialSetupWrapperProps) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const migrationsState = useMigrations(db, migrations as any);
  const whisper = useWhisper();
  const agent = useAgentContext();
  const t = useT();

  const steps: SetupStep[] = [
    {
      label: t.setup.database,
      status: statusOf(migrationsState.success, migrationsState.error),
      error: errorMessage(migrationsState.error),
    },
    {
      label: t.setup.voiceModel,
      status: statusOf(whisper.isReady, whisper.error),
      progress: whisper.downloadProgress,
      error: whisper.error,
    },
    {
      label: t.setup.agentModel,
      status: statusOf(agent.isReady, agent.error),
      progress: agent.downloadProgress,
      error: agent.error,
    },
  ];

  if (steps.every((step) => step.status === 'done')) {
    return children;
  }

  return <SetupProgress steps={steps} />;
}
