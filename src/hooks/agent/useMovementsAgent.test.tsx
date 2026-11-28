import type { Services } from '@/container';
import { parseNewMovement } from '@/features/movements/model';
import { queryKeys } from '@/hooks/queryKeys';
import { addNewExpenseTurn, scriptedLLM } from '@/test-utils/fake-llm';
import { agentWrapper } from '@/test-utils/providers';
import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { ZodError } from 'zod';
import { useMovementsAgent } from './useMovementsAgent';

jest.mock('@/utils/dates/date-tools', () => ({ ...jest.requireActual('@/utils/dates/date-tools'), getTodayDate: () => '2026-11-25' }));

// The movement service's record, stubbed to control what saving returns or throws.
const register = jest.fn();
const services = { movements: { list: async () => [], record: register } } as unknown as Services;
// What the user saves from the card (they picked the category there).
const values = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };
// What the agent stages: no category, today's date.
const staged = { name: 'Almuerzo', amount: -4500, category: '', date: '2026-11-25' };

let queryClient: QueryClient;

async function setup(turns: Parameters<typeof scriptedLLM>[0]) {
  const llm = scriptedLLM(turns);
  queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const hook = await renderHook(() => useMovementsAgent(), { wrapper: agentWrapper(llm.askLLM, queryClient, services) });
  return { ...llm, hook, invalidate };
}

beforeEach(() => {
  register.mockReset();
});

// Cached queries hold gc timers that keep a single-file Jest run from exiting.
afterEach(() => queryClient?.clear());

describe('useMovementsAgent', () => {
  it('uses the movements prompt without a date and only addNewExpense', async () => {
    const { hook, requests } = await setup([{ text: 'Hola' }]);

    await act(() => hook.result.current.askAgent('hola'));

    expect(requests[0].messages[0].content).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(requests[0].toolNames).toEqual(['addNewExpense']);
  });

  it('stages a draft (no category, today) without writing to the DB, and ends with the fixed reply', async () => {
    const { hook, requests } = await setup([addNewExpenseTurn({ name: 'Almuerzo', amount: '4.500' })]);

    let reply = '';
    await act(async () => {
      reply = await hook.result.current.askAgent('gasté 4500 en almuerzo');
    });

    expect(hook.result.current.draft).toEqual({ id: 1, status: 'review', values: staged });
    expect(reply).toBe('Revisa el gasto y confírmalo.');
    expect(requests).toHaveLength(1);
    expect(register).not.toHaveBeenCalled();
  });

  it('never sends the draft as context, and marks it open until saved', async () => {
    register.mockResolvedValue({ id: 1, ...values });
    const { hook, requests } = await setup([addNewExpenseTurn({ name: 'Almuerzo', amount: '4500' }), { text: 'ok' }]);

    expect(hook.result.current.draftOpen).toBe(false);
    await act(() => hook.result.current.askAgent('gasté 4500 en almuerzo'));
    expect(hook.result.current.draftOpen).toBe(true);

    await act(async () => {
      await hook.result.current.confirmDraft(values);
    });
    expect(hook.result.current.draftOpen).toBe(false);
    await act(() => hook.result.current.askAgent('otro gasto'));
    expect(requests[1].messages).toHaveLength(2);
    expect(requests[1].messages[0].content).not.toMatch(/Almuerzo/);
  });

  it('confirmDraft saves and refreshes the movement list', async () => {
    register.mockResolvedValue({ id: 7, ...values });
    const { hook, invalidate } = await setup([addNewExpenseTurn(values)]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft(values);
    });

    expect(result).toEqual({ ok: true });
    expect(register).toHaveBeenCalledWith(values);
    expect(hook.result.current.draft).toEqual({ id: 1, status: 'saved', values: { id: 7, ...values } });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.movements.all });
  });

  it('confirmDraft maps a ZodError to the first message per field and returns to review', async () => {
    register.mockRejectedValue(
      new ZodError([
        { code: 'custom', path: ['name'], message: 'Nombre muy corto', input: 'Pan' },
        { code: 'custom', path: ['name'], message: 'segundo', input: 'Pan' },
        { code: 'custom', path: ['date'], message: 'Fecha inválida', input: 'x' },
      ] as any),
    );
    const { hook } = await setup([addNewExpenseTurn(values)]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft({ ...values, name: 'Pan' });
    });

    expect(result).toEqual({ ok: false, fieldErrors: { name: 'Nombre muy corto', date: 'Fecha inválida' } });
    expect(hook.result.current.draft?.status).toBe('review');
  });

  // record runs the real validation and "saves" only what passes it (service.test.ts checks nothing is stored).
  it.each(['', '.', '  ', null])('confirmDraft never saves an empty amount %p', async (amount) => {
    register.mockImplementation(async (input: unknown) => ({ id: 1, ...parseNewMovement(input) }));
    const { hook } = await setup([addNewExpenseTurn(values)]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft({ ...values, amount });
    });

    expect(result).toEqual({ ok: false, fieldErrors: { amount: 'El monto debe ser un número válido' } });
    expect(hook.result.current.draft?.status).toBe('review');
  });

  it('confirmDraft returns a message for other errors', async () => {
    register.mockRejectedValue(new Error('disk full'));
    const { hook } = await setup([addNewExpenseTurn(values)]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft(values);
    });

    expect(result).toEqual({ ok: false, message: 'disk full' });
  });

  it('gives each staged draft a new id, even with the same values', async () => {
    const { hook } = await setup([addNewExpenseTurn({ name: 'Almuerzo', amount: '4500' }), addNewExpenseTurn({ name: 'Almuerzo', amount: '4500' })]);
    await act(() => hook.result.current.askAgent('gasté 4500 en almuerzo'));
    await act(async () => hook.result.current.discardDraft());
    await act(() => hook.result.current.askAgent('gasté 4500 en almuerzo'));

    expect(hook.result.current.draft).toEqual({ id: 2, status: 'review', values: staged });
  });

  it('discardDraft marks the draft discarded', async () => {
    const { hook } = await setup([addNewExpenseTurn(values)]);
    await act(() => hook.result.current.askAgent('x'));

    await act(async () => hook.result.current.discardDraft());
    expect(hook.result.current.draft?.status).toBe('discarded');
    expect(hook.result.current.draftOpen).toBe(false);
  });
});
