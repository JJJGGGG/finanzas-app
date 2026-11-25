import { scriptedLLM } from '@/test-utils/fake-llm';
import { agentWrapper } from '@/test-utils/providers';
import { act, renderHook } from '@testing-library/react-native';
import type { ToolDefinition } from './agent-context';
import { useAgent } from './use-agent';

const def = { systemPrompt: 'SYSTEM', tools: [] as readonly ToolDefinition[], toolFunctions: {} };

async function setup(turns: Parameters<typeof scriptedLLM>[0], buildContext?: () => string | null) {
  const llm = scriptedLLM(turns);
  const hook = await renderHook(() => useAgent(def, { buildContext }), { wrapper: agentWrapper(llm.askLLM) });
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

  it('carries the last exchange (without think tags) into the next call, not the full transcript', async () => {
    const { hook, requests } = await setup([
      { text: '<think>pienso</think>¿Cuánto fue?' },
      { text: 'Listo' },
      { text: 'ok' },
    ]);

    await act(() => hook.result.current.askAgent('gasté en comida'));
    await act(() => hook.result.current.askAgent('cinco mil'));
    await act(() => hook.result.current.askAgent('gracias'));

    expect(systemOf(requests[1])).toBe('SYSTEM\n\nÚltimo intercambio:\nUsuario: gasté en comida\nAsistente: ¿Cuánto fue?');
    expect(systemOf(requests[2])).toContain('Usuario: cinco mil');
    expect(systemOf(requests[2])).not.toContain('gasté en comida');
    expect(requests[2].messages).toHaveLength(2);
  });

  it('truncates a long carried answer to 300 characters', async () => {
    const long = 'a'.repeat(500);
    const { hook, requests } = await setup([{ text: long }, { text: 'ok' }]);

    await act(() => hook.result.current.askAgent('x'));
    await act(() => hook.result.current.askAgent('y'));

    expect(systemOf(requests[1])).toContain(`Asistente: ${'a'.repeat(300)}…`);
    expect(systemOf(requests[1])).not.toContain('a'.repeat(301));
  });

  it('adds buildContext after the last exchange', async () => {
    const { hook, requests } = await setup([{ text: 'uno' }, { text: 'dos' }], () => 'Borrador actual (sin guardar): {}');

    await act(() => hook.result.current.askAgent('x'));
    await act(() => hook.result.current.askAgent('y'));

    expect(systemOf(requests[0])).toBe('SYSTEM\n\nBorrador actual (sin guardar): {}');
    expect(systemOf(requests[1])).toMatch(/Último intercambio:[\s\S]*\n\nBorrador actual/);
  });

  it('clearCarryOver drops the exchange but keeps the transcript', async () => {
    const { hook, requests } = await setup([{ text: 'uno' }, { text: 'dos' }]);

    await act(() => hook.result.current.askAgent('x'));
    await act(async () => hook.result.current.clearCarryOver());
    await act(() => hook.result.current.askAgent('y'));

    expect(systemOf(requests[1])).toBe('SYSTEM');
    expect(hook.result.current.messages).toHaveLength(4);
  });

  it('reset clears both', async () => {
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
