import { scriptedLLM } from '@/test-utils/fake-llm';
import { agentWrapper } from '@/test-utils/providers';
import { getLastMovement, registerMovement } from '@/utils/db/movement-repository';
import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { ZodError } from 'zod';
import { useMovementsAgent } from './useMovementsAgent';

jest.mock('@/utils/db/movement-repository', () => ({
  getLastMovement: jest.fn(),
  registerMovement: jest.fn(),
}));
jest.mock('@/utils/dates/date-tools', () => ({ ...jest.requireActual('@/utils/dates/date-tools'), getTodayDate: () => '2026-11-25' }));

const register = registerMovement as jest.Mock;
const values = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };
const addCall = (args: object) => ({
  toolCalls: [{ id: 'c', name: 'addNewExpense', arguments: JSON.stringify(args) }],
});

async function setup(turns: Parameters<typeof scriptedLLM>[0]) {
  const llm = scriptedLLM(turns);
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const hook = await renderHook(() => useMovementsAgent(), { wrapper: agentWrapper(llm.askLLM, queryClient) });
  return { ...llm, hook, invalidate };
}

beforeEach(() => {
  register.mockReset();
  (getLastMovement as jest.Mock).mockReset();
});

describe('useMovementsAgent', () => {
  it('uses the movements prompt without a date and all tools', async () => {
    const { hook, requests } = await setup([{ text: 'Hola' }]);

    await act(() => hook.result.current.askAgent('hola'));

    expect(requests[0].messages[0].content).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(requests[0].toolNames).toEqual(['getLastMovement', 'addNewExpense', 'getDateFromToday']);
  });

  it('stages a draft from addNewExpense without writing to the DB', async () => {
    const { hook } = await setup([addCall({ ...values, amount: '4.500' }), { text: '¿Lo guardo?' }]);

    await act(() => hook.result.current.askAgent('gasté 4500 en almuerzo'));

    expect(hook.result.current.draft).toEqual({ status: 'review', values });
    expect(register).not.toHaveBeenCalled();
  });

  it('never sends the draft as context, and marks it open until saved', async () => {
    register.mockResolvedValue([{ id: 1, ...values }]);
    const { hook, requests } = await setup([addCall({ ...values, amount: '4500' }), { text: 'Revisa el gasto y confírmalo.' }, { text: 'ok' }]);

    expect(hook.result.current.draftOpen).toBe(false);
    await act(() => hook.result.current.askAgent('gasté 4500 en almuerzo'));
    expect(hook.result.current.draftOpen).toBe(true);

    await act(async () => {
      await hook.result.current.confirmDraft(values);
    });
    expect(hook.result.current.draftOpen).toBe(false);
    await act(() => hook.result.current.askAgent('otro gasto'));
    expect(requests[2].messages[0].content).not.toMatch(/Borrador|Almuerzo|Último intercambio/);
  });

  it('confirmDraft saves, clears carry-over and refreshes the gastos query', async () => {
    register.mockResolvedValue([{ id: 7, ...values }]);
    const { hook, invalidate } = await setup([addCall(values), { text: 'ok' }]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft(values);
    });

    expect(result).toEqual({ ok: true });
    expect(register).toHaveBeenCalledWith(values);
    expect(hook.result.current.draft).toEqual({ status: 'saved', values: { id: 7, ...values } });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['gastos'] });
  });

  it('confirmDraft maps a ZodError to the first message per field and returns to review', async () => {
    register.mockRejectedValue(
      new ZodError([
        { code: 'custom', path: ['name'], message: 'Nombre muy corto', input: 'Pan' },
        { code: 'custom', path: ['name'], message: 'segundo', input: 'Pan' },
        { code: 'custom', path: ['date'], message: 'Fecha inválida', input: 'x' },
      ] as any),
    );
    const { hook } = await setup([addCall(values), { text: 'ok' }]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft({ ...values, name: 'Pan' });
    });

    expect(result).toEqual({ ok: false, fieldErrors: { name: 'Nombre muy corto', date: 'Fecha inválida' } });
    expect(hook.result.current.draft?.status).toBe('review');
  });

  it('confirmDraft returns a message for other errors', async () => {
    register.mockRejectedValue(new Error('disk full'));
    const { hook } = await setup([addCall(values), { text: 'ok' }]);
    await act(() => hook.result.current.askAgent('x'));

    let result: any;
    await act(async () => {
      result = await hook.result.current.confirmDraft(values);
    });

    expect(result).toEqual({ ok: false, message: 'disk full' });
  });

  it('discardDraft marks the draft discarded and stops carrying it', async () => {
    const { hook, requests } = await setup([addCall(values), { text: 'ok' }, { text: 'ok' }]);
    await act(() => hook.result.current.askAgent('x'));

    await act(async () => hook.result.current.discardDraft());
    expect(hook.result.current.draft?.status).toBe('discarded');
    expect(hook.result.current.draftOpen).toBe(false);

    await act(() => hook.result.current.askAgent('y'));
    expect(requests[2].messages[0].content).not.toMatch(/Borrador|Último intercambio/);
  });
});
