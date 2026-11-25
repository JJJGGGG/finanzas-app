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

export function llamaServerAskLLM(baseUrl: string, seed?: number): AgentContextProps['askLLM'] {
  return async (messages: Message[], tools: readonly ToolDefinition[]) => {
    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages.map(toOpenAIMessage),
        tools,
        tool_choice: 'auto',
        seed,
        ...SAMPLING,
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
