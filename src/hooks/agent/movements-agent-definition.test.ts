import { ALLOWED_CATEGORIES } from '@/db/schema';
import { scriptedLLM } from '@/test-utils/fake-llm';
import { runAgent } from './common/run-agent';
import {
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
  MOVEMENTS_AGENT_TOOLS,
} from './movements-agent-definition';

const TODAY = '2026-11-25';

function makeDeps() {
  return {
    getLastMovement: jest.fn(async () => ({ id: 1, name: 'Almuerzo', amount: -4500, category: 'Comida', date: TODAY })),
    stageDraft: jest.fn(),
    getToday: jest.fn(() => TODAY),
  };
}

describe('system prompt', () => {
  const prompt = buildMovementsSystemPrompt(TODAY, 'es');

  it('includes the injected date', () => {
    expect(prompt).toContain(`Today's date is ${TODAY}`);
  });

  it('asks for Spanish answers when the setting is es', () => {
    expect(prompt).toContain('Answer always in Spanish.');
  });

  it('asks for English answers when the setting is en', () => {
    expect(buildMovementsSystemPrompt(TODAY, 'en')).toContain('Answer always in English.');
  });

  it('tells the model to use <tool_call> tags and retry failed calls', () => {
    expect(prompt).toContain('<tool_call>');
    expect(prompt).toMatch(/If a tool call fails/);
  });

  it('explains how to use the carried draft and last exchange', () => {
    expect(prompt).toMatch(/current draft is shown below/);
    expect(prompt).toMatch(/call addNewExpense again with the full updated values/);
    expect(prompt).toMatch(/last exchange is shown below/);
  });

  it('only mentions tools that exist', () => {
    const names = MOVEMENTS_AGENT_TOOLS.map((t) => t.function.name);
    const mentioned = prompt.match(/\b(get|add)[A-Z]\w+/g) ?? [];
    for (const m of mentioned) expect(names).toContain(m);
  });

  it('stays within the prompt budget planned for N_CTX', () => {
    // agent-context.tsx budgets ~600-900 prompt tokens incl. tool schemas; ~4 chars/token.
    const chars = prompt.length + JSON.stringify(MOVEMENTS_AGENT_TOOLS).length;
    expect(chars / 4).toBeLessThan(900);
  });

  it('matches the snapshot (review prompt changes deliberately)', () => {
    expect({ prompt, tools: MOVEMENTS_AGENT_TOOLS }).toMatchSnapshot();
  });
});

describe('tool schemas', () => {
  const fns = createMovementsToolFunctions(makeDeps());

  it('has a function for every tool and a tool for every function', () => {
    expect(MOVEMENTS_AGENT_TOOLS.map((t) => t.function.name).sort()).toEqual(Object.keys(fns).sort());
  });

  it('has unique names and non-empty descriptions', () => {
    const names = MOVEMENTS_AGENT_TOOLS.map((t) => t.function.name);
    expect(new Set(names).size).toBe(names.length);
    for (const t of MOVEMENTS_AGENT_TOOLS) expect(t.function.description.length).toBeGreaterThan(10);
  });

  it('uses object parameters with typed properties', () => {
    for (const t of MOVEMENTS_AGENT_TOOLS) {
      expect(t.type).toBe('function');
      expect(t.function.parameters.type).toBe('object');
      for (const prop of Object.values(t.function.parameters.properties) as any[]) {
        expect(['string', 'number', 'integer', 'boolean', 'object', 'array']).toContain(prop.type);
        expect(prop.description).toBeTruthy();
      }
    }
  });

  it('offers exactly the categories the schema accepts', () => {
    const add = MOVEMENTS_AGENT_TOOLS.find((t) => t.function.name === 'addNewExpense')!;
    expect((add.function.parameters.properties as any).category.enum).toEqual(ALLOWED_CATEGORIES);
  });

  it('asks addNewExpense for name, amount, category and date', () => {
    const add = MOVEMENTS_AGENT_TOOLS.find((t) => t.function.name === 'addNewExpense')!;
    expect(Object.keys(add.function.parameters.properties).sort()).toEqual(['amount', 'category', 'date', 'name']);
  });
});

describe('tool functions', () => {
  const base = { name: 'Almuerzo', category: 'Comida', date: TODAY };

  it.each([['4.500'], ['$ 4.500'], [4500], [-4500], ['-4500']])(
    'addNewExpense stages amount %p as -4500',
    async (amount) => {
      const deps = makeDeps();
      const result = JSON.parse(await createMovementsToolFunctions(deps).addNewExpense({ ...base, amount }));

      expect(deps.stageDraft).toHaveBeenCalledWith({ ...base, amount: -4500 });
      expect(result.status).toBe('pending_user_confirmation');
      expect(result.draft.amount).toBe(-4500);
    },
  );

  it.each([
    ['missing amount', { ...base }],
    ['spoken amount', { ...base, amount: 'cuatro mil' }],
    ['bad category', { ...base, amount: '4500', category: 'Transporte' }],
    ['bad date', { ...base, amount: '4500', date: 'ayer' }],
    ['short name', { ...base, amount: '4500', name: 'Pan' }],
    ['no params', undefined],
  ])('addNewExpense rejects %s without staging', async (_label, params) => {
    const deps = makeDeps();
    const result = await createMovementsToolFunctions(deps).addNewExpense(params as any);

    expect(deps.stageDraft).not.toHaveBeenCalled();
    expect(() => JSON.parse(result)).not.toThrow();
    expect(result).not.toContain('pending_user_confirmation');
  });

  it('getLastMovement returns the row as JSON', async () => {
    const deps = makeDeps();
    expect(JSON.parse(await createMovementsToolFunctions(deps).getLastMovement())).toMatchObject({ name: 'Almuerzo' });
  });

  it('getCurrentDate returns the date at call time', async () => {
    const deps = makeDeps();
    expect(await createMovementsToolFunctions(deps).getCurrentDate()).toBe(TODAY);
  });
});

describe('agent writes need confirmation', () => {
  it('a full agent run that calls addNewExpense only stages a draft', async () => {
    const deps = makeDeps();
    const { askLLM, requests } = scriptedLLM([
      { toolCalls: [{ id: 'c', name: 'addNewExpense', arguments: JSON.stringify({ name: 'Almuerzo', category: 'Comida', date: TODAY, amount: '4500' }) }] },
      { text: 'Te muestro el gasto para que lo confirmes.' },
    ]);

    await runAgent(
      { systemPrompt: buildMovementsSystemPrompt(TODAY, 'es'), tools: MOVEMENTS_AGENT_TOOLS, toolFunctions: createMovementsToolFunctions(deps) },
      'gasté 4500 en almuerzo',
      { askLLM },
    );

    expect(deps.stageDraft).toHaveBeenCalledTimes(1);
    expect(JSON.parse(requests[1].messages.at(-1)!.content).status).toBe('pending_user_confirmation');
  });

  // Staging is the only side effect available: the module has no way to write.
  it('the definition module never imports the DB layer', () => {
    const src = require('fs').readFileSync(require.resolve('./movements-agent-definition.ts'), 'utf8');
    expect(src).not.toMatch(/movement-repository|@\/db\/client|registerMovement/);
  });
});
