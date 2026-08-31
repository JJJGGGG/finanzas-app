import { SplashScreen } from 'expo-router';
import { ReactNode, useEffect } from "react";
import InitialSetupMigrationsWrapper from './initial-setup-migrations-wrapper';
import InitialSetupWhisperModelWrapper from './initial-setup-whisper-model-wrapper';

type InitialSetupWrapperProps = {
  children: ReactNode
}
export default function InitialSetupWrapper({children}: InitialSetupWrapperProps) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);  

  return (
    <InitialSetupMigrationsWrapper>
      <InitialSetupWhisperModelWrapper>
        {children}
      </InitialSetupWhisperModelWrapper>
    </InitialSetupMigrationsWrapper>
  );
}