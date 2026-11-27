import type { TokenData } from 'llama.rn';
import { useContext, useState } from 'react';
import { AgentContext, Message, ToolDefinition } from './agent-context';
import { buildCarriedContext, CarryOver, EMPTY_CARRY_OVER, nextCarryOver } from './carry-over';
import { AgentDefinition, runAgent } from './run-agent';

interface UseAgentOptions {
  // Domain state (e.g. the current draft) sent to the model on every call.
  buildContext?: () => string | null;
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
  const [carryOver, setCarryOver] = useState<CarryOver>(EMPTY_CARRY_OVER);

  function onToken(data: TokenData) {
    setPartialAnswer(data.content || '');
  }

  async function askAgent(userPrompt: string): Promise<string> {
    const context = buildCarriedContext(carryOver, buildContext?.());

    setMessages((prev) => [...prev, { role: 'user', content: userPrompt }]);

    try {
      const { text } = await runAgent(def, userPrompt, {
        askLLM,
        context,
        onToken,
      });

      setMessages((prev) => [...prev, { role: 'assistant', content: text }]);
      setCarryOver((prev) => nextCarryOver(prev, { type: 'exchange', user: userPrompt, answer: text }));
      return text;
    } finally {
      setPartialAnswer('');
    }
  }

  // Forget the carried exchange so the next request starts clean; keeps the transcript.
  function clearCarryOver() {
    setCarryOver((prev) => nextCarryOver(prev, { type: 'clear' }));
  }

  function reset() {
    setMessages([]);
    setCarryOver(EMPTY_CARRY_OVER);
  }

  return {
    askAgent,
    clearCarryOver,
    reset,
    partialAnswer,
    messages,
  };
}
