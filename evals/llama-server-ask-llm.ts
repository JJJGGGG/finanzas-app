import type { AgentContextProps, Message, ToolDefinition } from '@/hooks/agent/common/agent-context';

// askLLM backed by llama.cpp's `llama-server --jinja`. llama.rn wraps the same llama.cpp
// chat-template + tool-call parser, so the model sees the same prompt as on the phone.
// Keep the sampling settings in sync with completion() in src/hooks/agent/common/agent-context.tsx.
export const SAMPLING = {
  temperature: 0.2,
  repeat_penalty: 1.1,
  frequency_penalty: 0.5,
  presence_penalty: 0.4,
};

// Eval-only experiment (`--no-penalties`): the neutral values, so no token is pushed down for repeating.
const NO_PENALTIES = { repeat_penalty: 1, frequency_penalty: 0, presence_penalty: 0 };

export type AskOptions = {
  seed?: number;
  thinking?: boolean;
  penalties?: boolean;
  // Eval-only experiments (Phase 7, thinking on Qwen3); the phone does neither.
  // `stripThink`: drop earlier steps' <think> blocks from the history before sending.
  stripThink?: boolean;
  // `thinkAfterStage: false`: no thinking on the step right after addNewExpense staged a draft.
  thinkAfterStage?: boolean;
};

const THINK_BLOCK = /<think>[\s\S]*?<\/think>\s*/g;

function stagedLastStep(messages: Message[]): boolean {
  const last = messages[messages.length - 1];
  return last?.role === 'tool' && typeof last.content === 'string' && last.content.includes('pending_user_confirmation');
}

// `thinking` goes to the chat template as `enable_thinking`, and is sent as false too, so a
// thinking model never thinks unless asked. The phone's thinking budget can't be sent per
// request: llama-server takes it as a server flag (`--reasoning-budget`, see evals/README.md).
export function llamaServerAskLLM(baseUrl: string, { seed, thinking = false, penalties = true, stripThink = false, thinkAfterStage = true }: AskOptions = {}): AgentContextProps['askLLM'] {
  return async (messages: Message[], tools: readonly ToolDefinition[]) => {
    const sent = stripThink
      ? messages.map((m) => (m.role === 'assistant' && typeof m.content === 'string' ? { ...m, content: m.content.replace(THINK_BLOCK, '') } : m))
      : messages;
    const enableThinking = thinking && (thinkAfterStage || !stagedLastStep(messages));
    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: sent.map(toOpenAIMessage),
        tools,
        tool_choice: 'auto',
        seed,
        chat_template_kwargs: { enable_thinking: enableThinking },
        ...SAMPLING,
        ...(penalties ? {} : NO_PENALTIES),
      }),
    });
    if (!res.ok) throw new Error(`llama-server ${res.status}: ${await res.text()}`);

    const body = await res.json();
    const msg = body.choices?.[0]?.message ?? {};
    const reasoning = msg.reasoning_content ? `<think>${msg.reasoning_content}</think>` : '';
    return {
      text: `${reasoning}${msg.content ?? ''}`,
      tool_calls: msg.tool_calls?.map((c: any) => ({
        id: c.id,
        type: 'function',
        function: { name: c.function.name, arguments: c.function.arguments },
      })),
    } as any;
  };
}

// The OpenAI API wants tool-call arguments as a JSON string.
function toOpenAIMessage(m: Message) {
  if (!m.tool_calls?.length) return m;
  return {
    ...m,
    tool_calls: m.tool_calls.map((c) => ({
      ...c,
      function: {
        name: c.function.name,
        arguments: typeof c.function.arguments === 'string' ? c.function.arguments : JSON.stringify(c.function.arguments),
      },
    })),
  };
}
