import type { TokenData } from 'llama.rn';
import { useContext, useState } from 'react';
import { AgentContext, Message, ToolDefinition } from './agent-context';
import { AgentDefinition, runAgent } from './run-agent';

/**
 * Stateless agent for the UI: each askAgent call is a fresh model run with only the
 * system prompt and the user's message; nothing is carried between messages.
 * `messages` is a display-only transcript.
 */
export function useAgent<T extends readonly ToolDefinition[]>(def: AgentDefinition<T>) {
  const context = useContext(AgentContext);
  if (!context) throw new Error('useAgent debe ser ejecutado dentro de un AgentProvider.');
  const { askLLM } = context;

  const [messages, setMessages] = useState<Message[]>([]);
  const [partialAnswer, setPartialAnswer] = useState('');

  function onToken(data: TokenData) {
    setPartialAnswer(data.content || '');
  }

  async function askAgent(userPrompt: string): Promise<string> {
    setMessages((prev) => [...prev, { role: 'user', content: userPrompt }]);

    try {
      const { text } = await runAgent(def, userPrompt, { askLLM, onToken });
      setMessages((prev) => [...prev, { role: 'assistant', content: text }]);
      return text;
    } finally {
      setPartialAnswer('');
    }
  }

  function reset() {
    setMessages([]);
  }

  return {
    askAgent,
    reset,
    partialAnswer,
    messages,
  };
}
