import InitialLoadingBar from '@/components/initial-setup/initial-loading-bar';
import { useAgentContext } from '@/hooks/agent/common/agent-context';
import { ReactNode } from 'react';

type InitialSetupAgentModelWrapperProps = {
  children: ReactNode
}

export default function InitialSetupAgentModelWrapper({children}: InitialSetupAgentModelWrapperProps) {
  const { isReady, error: agentError, downloadProgress } = useAgentContext()

  if(!isReady) {
    return <InitialLoadingBar state="Downloading Agent model..." percentage={downloadProgress} />
  }
  
  return children;
}