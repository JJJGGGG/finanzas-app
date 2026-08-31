import InitialLoadingBar from '@/components/initial-setup/initial-loading-bar';
import { useAgent } from '@/hooks/use-agent';
import { ReactNode } from 'react';

type InitialSetupWhisperModelWrapperProps = {
  children: ReactNode
}

export default function InitialSetupWhisperModelWrapper({children}: InitialSetupWhisperModelWrapperProps) {
  const { isReady, error: agentError, downloadProgress } = useAgent()

  if(!isReady) {
    return <InitialLoadingBar state="Downloading Agent model..." percentage={downloadProgress} />
  }
  
  return children;
}