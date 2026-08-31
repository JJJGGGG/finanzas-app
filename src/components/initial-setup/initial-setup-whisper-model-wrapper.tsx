import InitialLoadingBar from '@/components/initial-setup/initial-loading-bar';
import { useWhisper } from '@/hooks/use-whisper';
import { ReactNode } from 'react';

type InitialSetupWhisperModelWrapperProps = {
  children: ReactNode
}

export default function InitialSetupWhisperModelWrapper({children}: InitialSetupWhisperModelWrapperProps) {
  const { isReady, error: whisperError, downloadProgress } = useWhisper()

  if(!isReady) {
    return <InitialLoadingBar state="Downloading Speech to Text model..." percentage={downloadProgress} />
  }
  
  return children;
}