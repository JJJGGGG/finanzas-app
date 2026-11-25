import { visibleContent } from '@/components/messages/message-bubble';
import { TokenData } from 'llama.rn';
import { useContext, useState } from 'react';
import { AgentContext, Message, ToolDefinition } from './agent-context';
import { AgentDefinition, runAgent } from './run-agent';

type Exchange = { user: string; assistant: string };

interface UseAgentOptions {
  // Domain state (e.g. the current draft) sent to the model on every call.
  buildContext?: () => string | null;
}

const MAX_CARRIED_ANSWER_CHARS = 300;

function describeExchange({ user, assistant }: Exchange): string {
  const answer = assistant.length > MAX_CARRIED_ANSWER_CHARS
    ? `${assistant.slice(0, MAX_CARRIED_ANSWER_CHARS)}…`
    : assistant;
  return `Último intercambio:\nUsuario: ${user}\nAsistente: ${answer}`;
}

/**
 * Stateless agent for the UI: each askAgent call is a fresh model run that only
 * carries the last exchange plus the domain context, never the whole transcript.
 * `messages` is a display-only transcript.
 */
export function useAgent<T extends readonly ToolDefinition[]>(
  def: AgentDefinition<T>,
  { buildContext }: UseAgentOptions = {},
) {
  const context = useContext(AgentContext);
  if (!context) throw new Error('useAgent debe ser ejecutado dentro de un AgentProvider.');
  const { askLLM } = context;

  const [messages, setMessages] = useState<Message[]>([]);
  const [partialAnswer, setPartialAnswer] = useState('');
  const [lastExchange, setLastExchange] = useState<Exchange | null>(null);

  function onToken(data: TokenData) {
    setPartialAnswer(data.content || '');
  }

  async function askAgent(userPrompt: string): Promise<string> {
    const contextBlocks = [
      lastExchange && describeExchange(lastExchange),
      buildContext?.(),
    ].filter(Boolean);

    setMessages((prev) => [...prev, { role: 'user', content: userPrompt }]);

    try {
      const { text } = await runAgent(def, userPrompt, {
        askLLM,
        context: contextBlocks.length > 0 ? contextBlocks.join('\n\n') : null,
        onToken,
      });

      setMessages((prev) => [...prev, { role: 'assistant', content: text }]);
      setLastExchange({ user: userPrompt, assistant: visibleContent(text) });
      return text;
    } finally {
      setPartialAnswer('');
    }
  }

  // Forget the carried exchange so the next request starts clean; keeps the transcript.
  function clearCarryOver() {
    setLastExchange(null);
  }

  function reset() {
    setMessages([]);
    setLastExchange(null);
  }

  return {
    askAgent,
    clearCarryOver,
    reset,
    partialAnswer,
    messages,
  };
}
