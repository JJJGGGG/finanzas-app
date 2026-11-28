import { isLoggingAgentPrompt, isLoggingAgentTools } from '@/config/app-config';
import type { LlamaContext, NativeCompletionResult, TokenData } from 'llama.rn';

// See N_CTX in load-llama-model.ts: both limits must fit together.
const THINKING_BUDGET = 1024;

type ChatContext = Pick<LlamaContext, 'completion' | 'getFormattedChat'>;

// Keep in sync with SAMPLING in evals/llama-server-ask-llm.ts, so the evals measure the phone's settings.
const COMPLETION_SETTINGS = {
  tool_choice: 'auto',
  enable_thinking: true,
  reasoning_format: 'auto',
  thinking_forced_open: true,
  thinking_budget_tokens: THINKING_BUDGET,
  thinking_budget_message: "thinking budget exceeded, let's answer now.",
  temperature: 0.2,
  penalty_repeat: 1.1,
  penalty_freq: 0.5,
  penalty_present: 0.4,
} as const;

async function logRequest(context: ChatContext, messages: readonly object[], tools: readonly object[]) {
  if (isLoggingAgentTools()) console.log('[agent] tools:', tools);
  if (isLoggingAgentPrompt()) {
    const rawPrompt = await context.getFormattedChat(messages as any, null, { tools, tool_choice: 'auto' });
    console.log('[agent] raw prompt:', rawPrompt);
  }
}

/**
 * The agent's language model on llama.rn: one chat completion at a time, since the native
 * context can't run two. The guard lives in this object, so create exactly one per loaded
 * context. Its `ask` matches `LanguageModel` in src/features/agent/service.ts.
 */
export function createLlamaLanguageModel(context: ChatContext) {
  let busy = false;
  return {
    ask: async (
      messages: readonly object[],
      tools: readonly object[],
      onToken?: (token: TokenData) => void,
    ): Promise<NativeCompletionResult> => {
      if (busy) throw new Error('Agent is being used.');
      busy = true;
      try {
        await logRequest(context, messages, tools);
        return await context.completion({ messages: messages as any, tools: tools as any, ...COMPLETION_SETTINGS }, (data) =>
          onToken?.(data),
        );
      } finally {
        busy = false;
      }
    },
  };
}
