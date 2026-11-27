import { scriptedLLM } from '@/test-utils/fake-llm';
import type { ToolDefinition } from './agent-context';
import { AgentDefinition, runAgent, ToolError } from './run-agent';

const tools = [
  {
    type: 'function',
    function: {
      name: 'echo',
      description: 'Echoes its input.',
      parameters: { type: 'object', properties: { value: { type: 'string' } } },
    },
  },
] as const satisfies readonly ToolDefinition[];

function makeDef(overrides: Partial<AgentDefinition<typeof tools>> = {}) {
  const echo = jest.fn(async (params: { value?: string }) => `eco:${params.value ?? ''}`);
  const def: AgentDefinition<typeof tools> = {
    systemPrompt: 'SYSTEM',
    tools,
    toolFunctions: { echo },
    ...overrides,
  };
  return { def, echo };
}

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('runAgent', () => {
  it('returns the text when the model answers without tools', async () => {
    const { def } = makeDef();
    const { askLLM, requests } = scriptedLLM([{ text: 'Hola' }]);

    const result = await runAgent(def, 'hola', { askLLM });

    expect(result.text).toBe('Hola');
    expect(requests).toHaveLength(1);
    expect(requests[0].messages).toEqual([
      { role: 'system', content: 'SYSTEM' },
      { role: 'user', content: 'hola' },
    ]);
    expect(requests[0].toolNames).toEqual(['echo']);
  });

  describe('end_in_tool_use', () => {
    const endingTools = [{ ...tools[0], end_in_tool_use: true }] as const satisfies readonly ToolDefinition[];

    it('ends the run when the tool succeeds, with its output as the reply', async () => {
      const echo = jest.fn(async () => 'Revisa el gasto y confírmalo.');
      const def: AgentDefinition<typeof endingTools> = { systemPrompt: 'SYSTEM', tools: endingTools, toolFunctions: { echo } };
      const { askLLM, requests } = scriptedLLM([{ toolCalls: [{ id: 'c', name: 'echo', arguments: '{}' }] }]);

      const result = await runAgent(def, 'x', { askLLM });

      expect(result.text).toBe('Revisa el gasto y confírmalo.');
      expect(requests).toHaveLength(1);
      expect(result.messages.at(-1)).toEqual({ role: 'tool', tool_call_id: 'c', content: 'Revisa el gasto y confírmalo.' });
    });

    it('keeps looping when the tool fails, so the model sees the error', async () => {
      const echo = jest.fn(async () => {
        throw new ToolError('{"status":"error","errors":{"value":"missing"}}');
      });
      const def: AgentDefinition<typeof endingTools> = { systemPrompt: 'SYSTEM', tools: endingTools, toolFunctions: { echo } };
      const { askLLM, requests } = scriptedLLM([{ toolCalls: [{ id: 'c', name: 'echo', arguments: '{}' }] }, { text: 'Falta el valor.' }]);

      const result = await runAgent(def, 'x', { askLLM });

      expect(result.text).toBe('Falta el valor.');
      expect(requests[1].messages.at(-1)!.content).toBe('{"status":"error","errors":{"value":"missing"}}');
    });

    it('never sends end_in_tool_use to the model', async () => {
      const def: AgentDefinition<typeof endingTools> = {
        systemPrompt: 'SYSTEM',
        tools: endingTools,
        toolFunctions: { echo: jest.fn(async () => 'ok') },
      };
      const askLLM = jest.fn(async (_messages: unknown, _tools: readonly ToolDefinition[]) => ({ text: 'hola' }) as any);

      await runAgent(def, 'x', { askLLM });

      expect(askLLM.mock.calls[0][1][0]).not.toHaveProperty('end_in_tool_use');
    });
  });

  it('runs a tool call and sends the result back with the matching id', async () => {
    const { def, echo } = makeDef();
    const { askLLM, requests } = scriptedLLM([
      { toolCalls: [{ id: 'c1', name: 'echo', arguments: '{"value":"a"}' }] },
      { text: 'listo' },
    ]);

    const result = await runAgent(def, 'x', { askLLM });

    expect(echo).toHaveBeenCalledWith({ value: 'a' });
    expect(result.text).toBe('listo');
    expect(requests[1].messages.at(-1)).toEqual({ role: 'tool', tool_call_id: 'c1', content: 'eco:a' });
  });

  it('accepts arguments already parsed as an object, and empty arguments', async () => {
    const { def, echo } = makeDef();
    const { askLLM } = scriptedLLM([
      { toolCalls: [{ id: 'a', name: 'echo', arguments: { value: 'obj' } }, { id: 'b', name: 'echo', arguments: '' }] },
      { text: 'ok' },
    ]);

    await runAgent(def, 'x', { askLLM });

    expect(echo).toHaveBeenNthCalledWith(1, { value: 'obj' });
    expect(echo).toHaveBeenNthCalledWith(2, {});
  });

  it('generates an id for calls without one', async () => {
    const { def } = makeDef();
    const { askLLM, requests } = scriptedLLM([{ toolCalls: [{ name: 'echo', arguments: '{}' }] }, { text: 'ok' }]);

    await runAgent(def, 'x', { askLLM });

    const [assistant, tool] = requests[1].messages.slice(-2);
    const id = assistant.tool_calls![0].id;
    expect(id).toMatch(/^call_echo_/);
    expect(tool.tool_call_id).toBe(id);
  });

  it.each([
    ['invalid JSON', 'echo', '{value:', /no son JSON válido/],
    ['a JSON array', 'echo', '[1,2]', /deben ser un objeto JSON/],
    ['an unexpected type', 'echo', 42, /tipo inesperado/],
    ['an unknown tool', 'borrarTodo', '{}', /not registered/],
  ])('reports %s back to the model instead of throwing', async (_label, name, args, pattern) => {
    const { def, echo } = makeDef();
    const { askLLM, requests } = scriptedLLM([{ toolCalls: [{ id: 'c', name, arguments: args }] }, { text: 'ok' }]);

    const result = await runAgent(def, 'x', { askLLM });

    expect(result.text).toBe('ok');
    expect(echo).not.toHaveBeenCalled();
    const toolMsg = requests[1].messages.at(-1)!;
    expect(toolMsg.role).toBe('tool');
    expect(toolMsg.content).toMatch(/^Error al ejecutar la herramienta/);
    expect(toolMsg.content).toMatch(pattern);
  });

  it('reports a throwing tool function back to the model', async () => {
    const echo = jest.fn(async () => {
      throw new Error('db caída');
    });
    const { def } = makeDef({ toolFunctions: { echo } });
    const { askLLM, requests } = scriptedLLM([{ toolCalls: [{ id: 'c', name: 'echo', arguments: '{}' }] }, { text: 'ok' }]);

    await runAgent(def, 'x', { askLLM });

    expect(requests[1].messages.at(-1)!.content).toMatch(/db caída/);
  });

  it('answers every call in a multi-call turn', async () => {
    const { def } = makeDef();
    const { askLLM, requests } = scriptedLLM([
      { toolCalls: [{ id: '1', name: 'echo', arguments: '{"value":"a"}' }, { id: '2', name: 'nope', arguments: '{}' }] },
      { text: 'ok' },
    ]);

    await runAgent(def, 'x', { askLLM });

    const toolMsgs = requests[1].messages.filter((m) => m.role === 'tool');
    expect(toolMsgs.map((m) => m.tool_call_id)).toEqual(['1', '2']);
  });

  it('throws after maxTurns without a final answer', async () => {
    const { def } = makeDef({ maxTurns: 3 });
    const { askLLM } = scriptedLLM([{ toolCalls: [{ id: 'c', name: 'echo', arguments: '{}' }] }]);

    await expect(runAgent(def, 'x', { askLLM })).rejects.toThrow(/límite de pasos/);
    expect(askLLM).toHaveBeenCalledTimes(3);
  });

  it('defaults to 5 turns', async () => {
    const { def } = makeDef();
    const { askLLM } = scriptedLLM([{ toolCalls: [{ id: 'c', name: 'echo', arguments: '{}' }] }]);

    await expect(runAgent(def, 'x', { askLLM })).rejects.toThrow();
    expect(askLLM).toHaveBeenCalledTimes(5);
  });
});
