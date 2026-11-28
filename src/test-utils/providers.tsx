import { AgentContext, AgentContextProps } from '@/hooks/agent/common/agent-context';
import { ServicesContext } from '@/hooks/services';
import { LanguageSettingProvider } from '@/hooks/use-language-setting';
import { MaskSettingProvider } from '@/hooks/use-mask-setting';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ContextType, ReactNode } from 'react';

export function agentWrapper(
  askLLM: AgentContextProps['askLLM'],
  queryClient = new QueryClient(),
  services: ContextType<typeof ServicesContext> = null,
) {
  const value: AgentContextProps = { isReady: true, error: null, downloadProgress: 100, askLLM };
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <LanguageSettingProvider>
          <ServicesContext.Provider value={services}>
            <AgentContext.Provider value={value}>
              <MaskSettingProvider>{children}</MaskSettingProvider>
            </AgentContext.Provider>
          </ServicesContext.Provider>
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
