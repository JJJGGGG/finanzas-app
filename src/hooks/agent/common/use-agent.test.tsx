import { scriptedLLM } from '@/test-utils/fake-llm';
import { agentWrapper } from '@/test-utils/providers';
import { act, renderHook } from '@testing-library/react-native';
import type { ToolDefinition } from './agent-context';
import { useAgent } from './use-agent';

const def = { systemPrompt: 'SYSTEM', tools: [] as readonly ToolDefinition[], toolFunctions: {} };

async function setup(turns: Parameters<typeof scriptedLLM>[0]) {
  const llm = scriptedLLM(turns);
  const hook = await renderHook(() => useAgent(def), { wrapper: agentWrapper(llm.askLLM) });
  return { ...llm, hook };
}

const systemOf = (req: { messages: { content: string }[] }) => req.messages[0].content;

describe('useAgent', () => {
  it('sends only the system prompt and the user message on the first call', async () => {
    const { hook, requests } = await setup([{ text: 'Hola' }]);

    await act(() => hook.result.current.askAgent('hola'));

    expect(requests[0].messages).toEqual([
      { role: 'system', content: 'SYSTEM' },
      { role: 'user', content: 'hola' },
    ]);
    expect(hook.result.current.messages).toEqual([
      { role: 'user', content: 'hola' },
      { role: 'assistant', content: 'Hola' },
    ]);
  });

  it('sends each message on its own, without earlier exchanges', async () => {
    const { hook, requests } = await setup([{ text: '¿Cuánto fue?' }, { text: 'Listo' }]);

    await act(() => hook.result.current.askAgent('gasté en comida'));
    await act(() => hook.result.current.askAgent('cinco mil'));

    expect(requests[1].messages).toEqual([
      { role: 'system', content: 'SYSTEM' },
      { role: 'user', content: 'cinco mil' },
    ]);
  });

  it('reset clears the transcript', async () => {
    const { hook, requests } = await setup([{ text: 'uno' }, { text: 'dos' }]);

    await act(() => hook.result.current.askAgent('x'));
    await act(async () => hook.result.current.reset());
    expect(hook.result.current.messages).toEqual([]);

    await act(() => hook.result.current.askAgent('y'));
    expect(systemOf(requests[1])).toBe('SYSTEM');
  });

  it('streams tokens into partialAnswer and clears it at the end', async () => {
    let finish!: () => void;
    const askLLM = jest.fn(async (_m, _t, onToken) => {
      onToken?.({ token: 'Ho', content: 'Ho' });
      await new Promise<void>((resolve) => (finish = resolve));
      return { text: 'Hola' } as any;
    });
    const hook = await renderHook(() => useAgent(def), { wrapper: agentWrapper(askLLM) });

    let pending!: Promise<string>;
    await act(async () => {
      pending = hook.result.current.askAgent('x');
    });
    expect(hook.result.current.partialAnswer).toBe('Ho');

    await act(async () => {
      finish();
      await pending;
    });
    expect(hook.result.current.partialAnswer).toBe('');
  });

  it('clears partialAnswer and rethrows when the model fails, without recording an exchange', async () => {
    const askLLM = jest.fn().mockRejectedValueOnce(new Error('Agent is being used.')).mockResolvedValue({ text: 'ok' });
    const hook = await renderHook(() => useAgent(def), { wrapper: agentWrapper(askLLM) });

    await act(async () => {
      await expect(hook.result.current.askAgent('x')).rejects.toThrow('Agent is being used.');
    });
    expect(hook.result.current.partialAnswer).toBe('');

    await act(() => hook.result.current.askAgent('y'));
    expect(askLLM.mock.calls[1][0][0].content).toBe('SYSTEM');
  });

});
