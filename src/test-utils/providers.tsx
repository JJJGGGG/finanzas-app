import { AgentContext, AgentContextProps } from '@/hooks/agent/common/agent-context';
import { LanguageSettingProvider } from '@/hooks/use-language-setting';
import { MaskSettingProvider } from '@/hooks/use-mask-setting';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';

export function agentWrapper(askLLM: AgentContextProps['askLLM'], queryClient = new QueryClient()) {
  const value: AgentContextProps = { isReady: true, error: null, downloadProgress: 100, askLLM };
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <LanguageSettingProvider>
          <AgentContext.Provider value={value}>{children}</AgentContext.Provider>
        </LanguageSettingProvider>
      </QueryClientProvider>
    );
  };
}

export function SettingsProviders({ children }: { children: ReactNode }) {
  return (
    <LanguageSettingProvider>
      <MaskSettingProvider>{children}</MaskSettingProvider>
    </LanguageSettingProvider>
  );
}
