import { ALLOWED_CATEGORIES } from '@/db/schema';
import { scriptedLLM } from '@/test-utils/fake-llm';
import { runAgent } from './common/run-agent';
import type { Language } from '@/utils/settings/language-setting';
import {
  buildMovementsAgentTools,
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
} from './movements-agent-definition';

const TODAY = '2026-11-25';
const LANGUAGES: Language[] = ['es', 'en'];
const TOOLS = buildMovementsAgentTools('es');

function makeDeps() {
  return {
    getLastMovement: jest.fn(async () => ({ id: 1, name: 'Almuerzo', amount: -4500, category: 'Comida', date: TODAY })),
    stageDraft: jest.fn(),
    getToday: jest.fn(() => TODAY),
  };
}

describe('system prompt', () => {
  const prompt = buildMovementsSystemPrompt('es');

  it.each(LANGUAGES)('contains no date (%s); dates come from getDateFromToday', (language) => {
    expect(buildMovementsSystemPrompt(language)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('asks for Spanish answers when the setting is es', () => {
    expect(prompt).toContain('Always answer in Spanish.');
  });

  it('asks for English answers when the setting is en', () => {
    expect(buildMovementsSystemPrompt('en')).toContain('Always answer in English.');
  });

  it('tells the model to use <tool_call> tags and retry failed calls', () => {
    expect(prompt).toContain('<tool_call>');
    expect(prompt).toMatch(/If a tool returns an error, fix the arguments and call it again/);
  });

  it('explains how to use the last exchange, and never mentions a carried draft', () => {
    expect(prompt).toMatch(/last exchange is shown below/);
    expect(prompt).not.toMatch(/draft/i);
  });

  it.each(LANGUAGES)('uses the localized staged reply (%s)', (language) => {
    const expected = language === 'es' ? 'Revisa el gasto y confírmalo.' : 'Review the expense and confirm it.';
    expect(buildMovementsSystemPrompt(language)).toContain(`without repeating the values, e.g. "${expected}"`);
  });

  it('only mentions tools that exist', () => {
    const names = TOOLS.map((t) => t.function.name);
    const mentioned = prompt.match(/\b(get|add)[A-Z]\w+/g) ?? [];
    for (const m of mentioned) expect(names).toContain(m);
  });

  it.each(LANGUAGES)('stays within the prompt budget planned for N_CTX (%s)', (language) => {
    // agent-context.tsx budgets ~600-900 prompt tokens incl. tool schemas; ~4 chars/token.
    const chars = buildMovementsSystemPrompt(language).length + JSON.stringify(buildMovementsAgentTools(language)).length;
    expect(chars / 4).toBeLessThan(900);
  });

  it.each(LANGUAGES)('matches the snapshot (%s; review prompt changes deliberately)', (language) => {
    expect({ prompt: buildMovementsSystemPrompt(language), tools: buildMovementsAgentTools(language) }).toMatchSnapshot();
  });
});

describe.each(LANGUAGES)('tool schemas (%s)', (language) => {
  const fns = createMovementsToolFunctions(makeDeps());
  const tools = buildMovementsAgentTools(language);

  it('has a function for every tool and a tool for every function', () => {
    expect(tools.map((t) => t.function.name).sort()).toEqual(Object.keys(fns).sort());
  });

  it('has unique names and non-empty descriptions', () => {
    const names = tools.map((t) => t.function.name);
    expect(new Set(names).size).toBe(names.length);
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

  it('offers exactly the categories the schema accepts', () => {
    const add = tools.find((t) => t.function.name === 'addNewExpense')!;
    expect((add.function.parameters.properties as any).category.enum).toEqual(ALLOWED_CATEGORIES);
  });

  it('asks addNewExpense for name, amount, category and date', () => {
    const add = tools.find((t) => t.function.name === 'addNewExpense')!;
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
      expect(result).not.toHaveProperty('message');
    },
  );

  it.each([
    ['missing amount', { ...base }],
    ['spoken amount', { ...base, amount: 'cuatro mil' }],
    ['bad category', { ...base, amount: '4500', category: 'Transporte' }],
    ['bad date', { ...base, amount: '4500', date: 'ayer' }],
    ['short name', { ...base, amount: '4500', name: 'P' }],
    ['no params', undefined],
  ])('addNewExpense rejects %s without staging', async (_label, params) => {
    const deps = makeDeps();
    const result = await createMovementsToolFunctions(deps).addNewExpense(params as any);

    expect(deps.stageDraft).not.toHaveBeenCalled();
    const parsed = JSON.parse(result);
    expect(parsed.status).toBe('error');
    expect(Object.keys(parsed.errors).length).toBeGreaterThan(0);
  });

  it('addNewExpense returns a short error per field', async () => {
    const result = JSON.parse(
      await createMovementsToolFunctions(makeDeps()).addNewExpense({ name: 'Bencina', amount: '12,000.00', category: 'Otros' }),
    );
    expect(result).toEqual({
      status: 'error',
      errors: { amount: 'needs digits, got "12,000.00"' },
    });
  });

  it.each([['missing', undefined], ['empty', ''], ['null', null]])('addNewExpense defaults a %s date to today', async (_label, date) => {
    const deps = makeDeps();
    const result = JSON.parse(await createMovementsToolFunctions(deps).addNewExpense({ ...base, amount: '4500', date }));

    expect(result.status).toBe('pending_user_confirmation');
    expect(deps.stageDraft).toHaveBeenCalledWith({ ...base, amount: -4500, date: TODAY });
  });

  it('getLastMovement returns the row as JSON', async () => {
    const deps = makeDeps();
    expect(JSON.parse(await createMovementsToolFunctions(deps).getLastMovement())).toMatchObject({ name: 'Almuerzo' });
  });

  it('getLastMovement returns null when there is none', async () => {
    const deps = { ...makeDeps(), getLastMovement: jest.fn(async () => undefined) };
    expect(await createMovementsToolFunctions(deps).getLastMovement()).toBe('null');
  });

  it.each([
    ['no params', undefined, TODAY],
    ['empty params', {}, TODAY],
    ['dayDelta', { dayDelta: -1 }, '2026-11-24'],
    ['weekDelta', { weekDelta: -1 }, '2026-11-18'],
    ['monthDelta', { monthDelta: -1 }, '2026-10-25'],
    ['deltas add up', { weekDelta: -1, dayDelta: -2 }, '2026-11-16'],
    ['string delta', { dayDelta: '-3' }, '2026-11-22'],
  ])('getDateFromToday with %s returns the shifted date', async (_label, params, expected) => {
    const deps = makeDeps();
    expect(JSON.parse(await createMovementsToolFunctions(deps).getDateFromToday(params)).date).toBe(expected);
    expect(deps.getToday).toHaveBeenCalled();
  });

  it('getDateFromToday returns the weekday', async () => {
    // 2026-11-25 is a Wednesday; a week back is too.
    const fns = createMovementsToolFunctions(makeDeps());
    expect(JSON.parse(await fns.getDateFromToday({}))).toEqual({ date: TODAY, weekday: 'Wednesday' });
    expect(JSON.parse(await fns.getDateFromToday({ dayDelta: -2 }))).toEqual({ date: '2026-11-23', weekday: 'Monday' });
  });

  it.each([[{ dayDelta: 1.5 }], [{ weekDelta: 'ayer' }]])('getDateFromToday rejects %p with a JSON error', async (params) => {
    const result = JSON.parse(await createMovementsToolFunctions(makeDeps()).getDateFromToday(params));
    expect(result.error).toMatch(/must be an integer/);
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
      { systemPrompt: buildMovementsSystemPrompt('es'), tools: TOOLS, toolFunctions: createMovementsToolFunctions(deps) },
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
