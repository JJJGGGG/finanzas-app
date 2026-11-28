import { scriptedLLM } from '@/test-utils/fake-llm';
import type { Language } from '@/utils/settings/language-setting';
import { runAgent, ToolError } from './common/run-agent';
import {
  buildMovementsAgentTools,
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
  STAGED_REPLY,
} from './movements-agent-definition';

const TODAY = '2026-11-25';
const LANGUAGES: Language[] = ['es', 'en'];
const TOOLS = buildMovementsAgentTools('es');

function makeDeps(language: Language = 'es') {
  return {
    stageDraft: jest.fn(),
    getToday: jest.fn(() => TODAY),
    language,
  };
}

describe('system prompt', () => {
  const prompt = buildMovementsSystemPrompt('es');

  it.each(LANGUAGES)('contains no date (%s)', (language) => {
    expect(buildMovementsSystemPrompt(language)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('asks for Spanish answers when the setting is es', () => {
    expect(prompt).toContain('Always answer in Spanish.');
  });

  it('asks for English answers when the setting is en', () => {
    expect(buildMovementsSystemPrompt('en')).toContain('Always answer in English.');
  });

  it('tells the model to use <tool_call> tags, retry fixable errors and report missing values', () => {
    expect(prompt).toContain('<tool_call>');
    expect(prompt).toMatch(/If addNewExpense returns an error you can fix/);
    expect(prompt).toMatch(/say the whole expense again/);
  });

  it('never mentions a draft, a carried exchange, dates or categories', () => {
    expect(prompt).not.toMatch(/draft|last exchange|date|categor/i);
  });

  it('only mentions tools that exist', () => {
    const names = TOOLS.map((t) => t.function.name);
    const mentioned = prompt.match(/\b(get|add)[A-Z]\w+/g) ?? [];
    for (const m of mentioned) expect(names).toContain(m);
  });

  it.each(LANGUAGES)('stays within the prompt budget planned for N_CTX (%s)', (language) => {
    // agent-context.tsx budgets ~600-1000 prompt tokens incl. tool schemas; ~4 chars/token.
    const chars = buildMovementsSystemPrompt(language).length + JSON.stringify(buildMovementsAgentTools(language)).length;
    expect(chars / 4).toBeLessThan(1000);
  });

  it.each(LANGUAGES)('matches the snapshot (%s; review prompt changes deliberately)', (language) => {
    expect({ prompt: buildMovementsSystemPrompt(language), tools: buildMovementsAgentTools(language) }).toMatchSnapshot();
  });
});

describe.each(LANGUAGES)('tool schemas (%s)', (language) => {
  const fns = createMovementsToolFunctions(makeDeps(language));
  const tools = buildMovementsAgentTools(language);

  it('has a function for every tool and a tool for every function', () => {
    expect(tools.map((t) => t.function.name).sort()).toEqual(Object.keys(fns).sort());
  });

  it('has non-empty descriptions', () => {
    for (const t of tools) expect(t.function.description.length).toBeGreaterThan(10);
  });

  it('uses object parameters with typed properties', () => {
    for (const t of tools) {
      expect(t.type).toBe('function');
      expect(t.function.parameters.type).toBe('object');
      for (const prop of Object.values(t.function.parameters.properties) as any[]) {
        expect(['string', 'number', 'integer', 'boolean', 'object', 'array']).toContain(prop.type);
        expect(prop.description).toBeTruthy();
      }
    }
  });

  it('asks addNewExpense only for name and amount, and ends the run on success', () => {
    const add = tools.find((t) => t.function.name === 'addNewExpense')!;
    expect(Object.keys(add.function.parameters.properties).sort()).toEqual(['amount', 'name']);
    expect(add.end_in_tool_use).toBe(true);
  });
});

describe('tool functions', () => {
  const name = 'Almuerzo';

  it.each([['4.500'], ['$ 4.500'], [4500], [-4500], ['-4500']])(
    'addNewExpense stages amount %p as -4500, dated today with no category',
    async (amount) => {
      const deps = makeDeps();
      const result = await createMovementsToolFunctions(deps).addNewExpense({ name, amount });

      expect(deps.stageDraft).toHaveBeenCalledWith({ name, amount: -4500, category: '', date: TODAY });
      expect(result).toBe(STAGED_REPLY.es);
    },
  );

  it('ignores a category or date sent by the model', async () => {
    const deps = makeDeps();
    await createMovementsToolFunctions(deps).addNewExpense({ name, amount: '4500', category: 'Comida', date: '2026-01-01' });

    expect(deps.stageDraft).toHaveBeenCalledWith({ name, amount: -4500, category: '', date: TODAY });
  });

  it.each(LANGUAGES)('returns the localized staged reply (%s)', async (language) => {
    expect(await createMovementsToolFunctions(makeDeps(language)).addNewExpense({ name, amount: '4500' })).toBe(STAGED_REPLY[language]);
  });

  it.each([
    ['missing amount', { name }],
    ['spoken amount', { name, amount: 'cuatro mil' }],
    ['missing name', { amount: '4500' }],
    ['short name', { name: 'P', amount: '4500' }],
    ['no params', undefined],
  ])('addNewExpense rejects %s with a ToolError, without staging', async (_label, params) => {
    const deps = makeDeps();
    const call = createMovementsToolFunctions(deps).addNewExpense(params as any);

    await expect(call).rejects.toBeInstanceOf(ToolError);
    expect(deps.stageDraft).not.toHaveBeenCalled();
  });

  it('addNewExpense reports a short error per field', async () => {
    const call = createMovementsToolFunctions(makeDeps()).addNewExpense({ name: 'Bencina' });

    await expect(call).rejects.toThrow(JSON.stringify({ status: 'error', errors: { amount: 'missing; needs digits' } }));
  });
});

describe('agent writes need confirmation', () => {
  it('a full agent run that calls addNewExpense only stages a draft and ends with the fixed reply', async () => {
    const deps = makeDeps();
    const { askLLM, requests } = scriptedLLM([
      { toolCalls: [{ id: 'c', name: 'addNewExpense', arguments: JSON.stringify({ name: 'Almuerzo', amount: '4500' }) }] },
    ]);

    const result = await runAgent(
      { systemPrompt: buildMovementsSystemPrompt('es'), tools: TOOLS, toolFunctions: createMovementsToolFunctions(deps) },
      'gasté 4500 en almuerzo',
      { askLLM },
    );

    expect(deps.stageDraft).toHaveBeenCalledTimes(1);
    expect(result.text).toBe(STAGED_REPLY.es);
    expect(requests).toHaveLength(1);
  });

  it('a missing amount goes back to the model, which replies', async () => {
    const deps = makeDeps();
    const { askLLM, requests } = scriptedLLM([
      { toolCalls: [{ id: 'c', name: 'addNewExpense', arguments: JSON.stringify({ name: 'Bencina' }) }] },
      { text: 'Falta el monto. Dime el gasto completo.' },
    ]);

    const result = await runAgent(
      { systemPrompt: buildMovementsSystemPrompt('es'), tools: TOOLS, toolFunctions: createMovementsToolFunctions(deps) },
      'anota la bencina',
      { askLLM },
    );

    expect(deps.stageDraft).not.toHaveBeenCalled();
    expect(JSON.parse(requests[1].messages.at(-1)!.content).status).toBe('error');
    expect(result.text).toBe('Falta el monto. Dime el gasto completo.');
  });

  // Staging is the only side effect available: the module has no way to write.
  // Its only movements import is the pure model: not the index (which exports useRecordMovement),
  // not the repository, service or hooks, and nothing from db/.
  it('the definition module never imports the DB layer', () => {
    const src = require('fs').readFileSync(require.resolve('./movements-agent-definition.ts'), 'utf8');
    expect(src).not.toMatch(/features\/movements(['"]|\/(?!model['"]))|@\/db\//);
  });
});
