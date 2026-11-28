import type { AgentContextProps, Message } from '@/hooks/agent/common/agent-context';

type ScriptedCall = { name: string; arguments: unknown; id?: string };
export type ScriptedTurn = { text?: string; toolCalls?: ScriptedCall[] };

/**
 * A fake askLLM that replays scripted turns and records every request,
 * so tests can assert on exactly what the model would have been sent.
 */
export function scriptedLLM(turns: ScriptedTurn[]) {
  const requests: { messages: Message[]; toolNames: string[] }[] = [];
  let i = 0;

  const askLLM = jest.fn(async (messages: Message[], tools: readonly any[]) => {
    requests.push({
      messages: structuredClone(messages),
      toolNames: tools.map((t) => t.function.name),
    });
    const turn = turns[Math.min(i++, turns.length - 1)];
    return {
      text: turn.text ?? '',
      tool_calls: turn.toolCalls?.map((c) => ({
        id: c.id,
        type: 'function' as const,
        function: { name: c.name, arguments: c.arguments },
      })),
    } as any;
  }) as jest.Mock & AgentContextProps['askLLM'];

  return { askLLM, requests };
}

/** A scripted turn where the model calls addNewExpense with these arguments. */
export function addNewExpenseTurn(args: object, id = 'c'): ScriptedTurn {
  return { toolCalls: [{ id, name: 'addNewExpense', arguments: JSON.stringify(args) }] };
}
